use std::{
    io::{BufRead, BufReader, Write},
    path::{Path, PathBuf},
    process::{Child, ChildStdin, Command, Stdio},
    sync::{Arc, Mutex, mpsc::{self, Receiver}},
    time::Duration,
};
use serde_json::{Value, json};
#[cfg(windows)]
use std::os::windows::process::CommandExt;

struct Engine {
    child: Child,
    input: ChildStdin,
    responses: Receiver<String>,
}
impl Drop for Engine {
    fn drop(&mut self) {
        let _ = self.child.kill();
        let _ = self.child.wait();
    }
}

impl Engine {
    fn start(root: &Path) -> Result<Self, String> {
        let java = root.join("runtime/bin/java.exe");
        let classpath = std::env::join_paths([root.join("classes"), root.join("lib/*")])
            .map_err(|_| "Неверный путь LanguageTool")?;
        if !java.is_file() || !root.join("classes/worldbook/ProofreadingBridge.class").is_file() {
            return Err("Языковой модуль LanguageTool не установлен.".into());
        }
        let mut cmd = Command::new(java);
        cmd.current_dir(root).args(["-Xmx1024m", "-Dfile.encoding=UTF-8", "-cp"])
            .arg(classpath).arg("worldbook.ProofreadingBridge")
            .stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::null());
        #[cfg(windows)]
        cmd.creation_flags(0x08000000);
        let mut child = cmd.spawn().map_err(|_| "Не удалось запустить LanguageTool.")?;
        let input = child.stdin.take().ok_or("Нет канала LanguageTool")?;
        let stdout = child.stdout.take().ok_or("Нет ответа LanguageTool")?;
        let (tx, responses) = mpsc::channel();
        std::thread::spawn(move || {
            for line in BufReader::new(stdout).lines() {
                let Ok(line) = line else { break };
                if let Some(payload) = line.strip_prefix("WB:") {
                    if tx.send(payload.into()).is_err() { break; }
                }
            }
        });
        Ok(Self { child, input, responses })
    }

    fn check(&mut self, paragraphs: &[String]) -> Result<Value, String> {
        serde_json::to_writer(&mut self.input, &json!({"paragraphs": paragraphs})).map_err(|_| "Не удалось передать текст LanguageTool")?;
        self.input.write_all(b"\n").and_then(|_| self.input.flush()).map_err(|_| "LanguageTool остановлен")?;
        let response = self.responses.recv_timeout(Duration::from_secs(120)).map_err(|_| "LanguageTool не ответил")?;
        let result: Value = serde_json::from_str(&response).map_err(|_| "Некорректный ответ LanguageTool")?;
        if let Some(error) = result.get("error").and_then(Value::as_str) {
            return Err(error.into());
        }
        result.get("results").cloned().ok_or("Нет результатов LanguageTool".into())
    }
}

pub struct Proofreader {
    root: PathBuf,
    engine: Arc<Mutex<Option<Engine>>>,
}
impl Proofreader {
    pub fn new(root: PathBuf) -> Self {
        Self { root, engine: Arc::new(Mutex::new(None)) }
    }
}

#[tauri::command]
pub async fn check_manuscript(state: tauri::State<'_, Proofreader>, paragraphs: Vec<String>) -> Result<Value, String> {
    if paragraphs.len() > 64 || paragraphs.iter().any(|x| x.len() > 20_000)
        || paragraphs.iter().map(String::len).sum::<usize>() > 96_000 {
        return Err("Слишком большой фрагмент текста".into());
    }
    let engine = state.engine.clone();
    let root = state.root.clone();
    tauri::async_runtime::spawn_blocking(move || {
        let mut guard = engine.lock().map_err(|_| "LanguageTool недоступен")?;
        if guard.is_none() { *guard = Some(Engine::start(&root)?); }
        let result = guard.as_mut().unwrap().check(&paragraphs);
        if result.is_err() { *guard = None; }
        result
    }).await.map_err(|_| "Проверка прервана")?
}
