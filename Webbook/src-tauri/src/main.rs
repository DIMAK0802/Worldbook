#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
use std::{fs,io::Write,path::{Path,PathBuf},sync::Mutex};
use serde::Serialize;
mod proofreading;
use sha2::{Digest,Sha256};
struct Store { root: PathBuf, lock: Mutex<()> }
#[derive(Serialize)]
struct Project { id:String, name:String, count:usize }
#[derive(Serialize)]
struct Opened { xml:String, revision:String }
fn revision(s:&str)->String {format!("{:x}",Sha256::digest(s.as_bytes()))}
fn root()->Result<PathBuf,String>{
 let exe=std::env::current_exe().map_err(|e|e.to_string())?;
 let p=exe.parent().ok_or("Missing executable directory")?;
 if p.file_name().and_then(|x|x.to_str())==Some("Versions"){return Ok(p.parent().unwrap().join("Projects"));}
 if p.file_name().and_then(|x|x.to_str())==Some("Portable"){return Ok(p.join("Projects"));}
 let cwd=std::env::current_dir().map_err(|e|e.to_string())?;
 for a in cwd.ancestors(){if a.join("Portable").is_dir(){return Ok(a.join("Portable/Projects"));}}
 Err("Portable/Projects not found".into())
}
fn file(root:&Path,id:&str)->Result<PathBuf,String>{
 if id.is_empty()||!id.ends_with(".worldbook")||!id.chars().all(|c|c.is_ascii_alphanumeric()||c=='.'||c=='-'||c=='_')||id.contains(".."){return Err("Invalid project id".into())}
 let p=root.join(id);if p.symlink_metadata().map(|m|m.file_type().is_symlink()).unwrap_or(false){return Err("Symbolic links are not supported".into())} Ok(p)
}
fn inspect(xml:&str)->Result<(String,usize),String>{
 let doc=roxmltree::Document::parse(xml).map_err(|e|e.to_string())?;
 let r=doc.root_element();if r.tag_name().name()!="worldbook"||r.attribute("version")!=Some("1"){return Err("Unsupported project".into())}
 let name=r.attribute("name").filter(|n|!n.trim().is_empty()).ok_or("Missing project name")?;
 let characters=r.children().find(|x|x.has_tag_name("characters")).ok_or("Missing characters")?;
 let mut ids=std::collections::HashSet::new();let mut count=0;
 for c in characters.children().filter(|x|x.has_tag_name("character")){
 let id=c.attribute("id").filter(|s|!s.is_empty()).ok_or("Missing character id")?;
 if !ids.insert(id)||!c.children().any(|x|x.has_tag_name("name")&&x.text().map(|s|!s.trim().is_empty()).unwrap_or(false)){return Err("Invalid character".into())} count+=1;
 } Ok((name.to_string(),count))
}
#[tauri::command] fn list_projects(store:tauri::State<Store>)->Result<Vec<Project>,String>{
 let mut out=Vec::new();for e in fs::read_dir(&store.root).map_err(|e|e.to_string())?{let e=e.map_err(|e|e.to_string())?;if !e.file_type().map_err(|e|e.to_string())?.is_file(){continue}let id=e.file_name().to_string_lossy().to_string();if file(&store.root,&id).is_err(){continue}
 let xml=fs::read_to_string(e.path()).map_err(|e|e.to_string())?;let (name,count)=inspect(&xml).unwrap_or((format!("Не удалось прочитать: {}",id),0));out.push(Project{id,name,count});}out.sort_by(|a,b|a.name.cmp(&b.name));Ok(out)
}
#[tauri::command] fn open_project(store:tauri::State<Store>,id:String)->Result<Opened,String>{
 let xml=fs::read_to_string(file(&store.root,&id)?).map_err(|e|e.to_string())?;inspect(&xml)?;Ok(Opened{revision:revision(&xml),xml})
}
#[tauri::command] fn save_project(store:tauri::State<Store>,id:String,xml:String,expected:Option<String>)->Result<String,String>{
 let _lock=store.lock.lock().map_err(|e|e.to_string())?;inspect(&xml)?;let p=file(&store.root,&id)?;
 if p.exists(){let old=fs::read_to_string(&p).map_err(|e|e.to_string())?;if expected.as_deref()!=Some(revision(&old).as_str()){return Err("Проект изменён другим процессом. Откройте актуальную версию.".into())}
 if old==xml{return Ok(revision(&xml))}
 let backups=store.root.join("Backups");fs::create_dir_all(&backups).map_err(|e|e.to_string())?;let backup=backups.join(format!("{}-{}.bak",id,revision(&old)));if !backup.exists(){fs::write(backup,old).map_err(|e|e.to_string())?;}
 }else if expected.is_some(){return Err("Project was removed".into())}
 let mut tmp=tempfile::NamedTempFile::new_in(&store.root).map_err(|e|e.to_string())?;tmp.write_all(xml.as_bytes()).map_err(|e|e.to_string())?;tmp.as_file().sync_all().map_err(|e|e.to_string())?;
 if expected.is_none(){tmp.persist_noclobber(p).map_err(|e|e.to_string())?;}else{tmp.persist(p).map_err(|e|e.to_string())?;}Ok(revision(&xml))
}
fn main(){
 std::panic::set_hook(Box::new(|info| {
   if let Ok(exe)=std::env::current_exe() {
     if let Some(dir)=exe.parent(){let _=fs::write(dir.join("startup-error.txt"),format!("{}",info));}
   }
 }));

 if std::env::args().any(|a| a=="--verify-update"){
   let sample=r#"<worldbook version="1" name="Verification"><characters><character id="a"><name>Test</name></character></characters></worldbook>"#;
   assert_eq!(inspect(sample).unwrap(),("Verification".to_string(),1));
   assert!(inspect("<invalid/>").is_err());
   assert!(file(Path::new("."),"../test.worldbook").is_err());
   assert_ne!(revision(sample),revision("changed"));
   return;
 }
 let root=root().expect("Project directory");fs::create_dir_all(&root).expect("Project directory");
 let proofreader=proofreading::Proofreader::new(root.parent().expect("Portable directory").join("Tools/LanguageTool"));
 tauri::Builder::default().manage(proofreader).manage(Store{root,lock:Mutex::new(())}).invoke_handler(tauri::generate_handler![list_projects,open_project,save_project,proofreading::check_manuscript]).run(tauri::generate_context!()).expect("Worldbook startup");
}
