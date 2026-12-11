package worldbook;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.languagetool.JLanguageTool;
import org.languagetool.Languages;
import org.languagetool.rules.RuleMatch;
import org.languagetool.rules.ITSIssueType;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;

// Private stdin/stdout protocol; no HTTP listener, cloud API, or manuscript logging.
public final class ProofreadingBridge {
    private static final ObjectMapper JSON = new ObjectMapper();
    public static void main(String[] args) throws IOException {
        var output = new PrintWriter(new OutputStreamWriter(System.out, StandardCharsets.UTF_8), true);
        var input = new BufferedReader(new InputStreamReader(System.in, StandardCharsets.UTF_8));
        var language = Languages.getLanguageForShortCode("ru");
        var tool = new JLanguageTool(language);
        var literary = new LiteraryStyle(language);
        var lexicalReplacements = new HashMap<String, String>();
        try (var stream = ProofreadingBridge.class.getResourceAsStream("replacements.tsv")) {
            if (stream != null) {
                try (var reader = new BufferedReader(new InputStreamReader(stream, StandardCharsets.UTF_8))) {
                    for (String entry; (entry = reader.readLine()) != null;) {
                        var fields = entry.split("\t", 2);
                        if (fields.length == 2) lexicalReplacements.put(fields[0], fields[1]);
                    }
                }
            }
        }
        for (String line; (line = input.readLine()) != null;) {
            try {
                var request = JSON.readTree(line);
                var paragraphs = request.get("paragraphs");
                var results = new ArrayList<List<Map<String,Object>>>();
                for (var paragraph : paragraphs) {
                    var matches = new ArrayList<Map<String,Object>>();
                    String text = paragraph.asText();
                    for (RuleMatch match : tool.check(text)) {
                        String original = text.substring(match.getFromPos(), match.getToPos());
                        boolean simpleReplace = match.getRule().getId().equals("RU_SIMPLE_REPLACE");
                        String excluded = simpleReplace ? literary.exclusion(original) : "";
                        if (excluded.equals("normal") || (simpleReplace && literary.contains(original))) continue;
                        var type = match.getRule().getLocQualityIssueType();
                        boolean style = !excluded.equals("error") && (simpleReplace || type == ITSIssueType.Style || type == ITSIssueType.Register);
                        var issue = new LinkedHashMap<String,Object>();
                        issue.put("from", match.getFromPos());
                        issue.put("to", match.getToPos());
                        issue.put("message", match.getMessage());
                        issue.put("rule", match.getRule().getId());
                        issue.put("spelling", match.getRule().isDictionaryBasedSpellingRule());
                        issue.put("style", style);
                        var suggestions = new LinkedHashSet<String>();
                        if (match.getRule().isDictionaryBasedSpellingRule()) {
                            String replacement = lexicalReplacements.get(original.toLowerCase(Locale.ROOT));
                            if (replacement != null) suggestions.add(LiteraryStyle.caseLike(original, replacement));
                        }
                        suggestions.addAll(match.getSuggestedReplacements());
                        issue.put("replacements", suggestions.stream().limit(8).toList());
                        matches.add(issue);
                    }
                    matches.addAll(literary.check(text));
                    results.add(matches);
                }
                output.println("WB:" + JSON.writeValueAsString(Map.of("results",results)));
            } catch (Exception failure) {
                output.println("WB:" + JSON.writeValueAsString(Map.of("error","Проверка текста не выполнена.")));
            }
        }
    }
}
