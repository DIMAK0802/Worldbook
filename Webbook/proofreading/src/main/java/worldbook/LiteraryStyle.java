package worldbook;

import org.languagetool.AnalyzedToken;
import org.languagetool.Language;
import org.languagetool.synthesis.Synthesizer;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.regex.Pattern;

// RuProof's lexical style annotations, without its extension or rule engine.
final class LiteraryStyle {
    private static final Pattern WORD = Pattern.compile("(?<![\\p{L}\\p{N}_])[\\p{IsCyrillic}]+(?:[-‑][\\p{IsCyrillic}]+)*(?![\\p{L}\\p{N}_])");
    private final Map<String, String> lemmas = new LinkedHashMap<>();
    private final Map<String, Set<String>> forms = new LinkedHashMap<>();
    private final Map<String, String> exclusions = new HashMap<>();
    private final Set<String> genderChanges = new HashSet<>();

    LiteraryStyle(Language language) throws IOException {
        for (String line : lines("/worldbook/nonstandard.txt")) {
            String[] fields = line.split("\\s+=\\s+", 2);
            String word = lower(fields[0]);
            String replacement = fields.length == 2 ? fields[1].replaceFirst("\\s*https?://.*$", "").trim() : "";
            lemmas.put(word, replacement);
            forms.computeIfAbsent(word, ignored -> new LinkedHashSet<>());
            if (!replacement.isEmpty()) forms.get(word).add(replacement);
        }
        for (String line : lines("/worldbook/replace-style-exclusions.txt")) {
            String[] fields = line.split(":", 2);
            if (fields.length == 2) exclusions.put(lower(fields[1]), fields[0]);
        }
        Synthesizer synthesizer = language.getSynthesizer();
        for (String line : lines("/org/languagetool/resource/ru/added_custom.txt")) {
            String[] fields = line.split("\\t", 3);
            if (fields.length != 3) continue;
            String lemma = lower(fields[1]), form = lower(fields[0]), tag = fields[2];
            if (!lemmas.containsKey(lemma)) continue;
            Set<String> replacements = forms.computeIfAbsent(form, ignored -> new LinkedHashSet<>());
            String replacement = lemmas.get(lemma);
            if (replacement.isEmpty() || replacement.contains(" ")) continue;
            String[] synthesized = synthesize(synthesizer, replacement, tag);
            if (synthesized.length == 0 && tag.startsWith("NN:")) {
                // A literary synonym can have another grammatical gender.
                // Retain number and case and explicitly warn about agreement.
                for (String gender : List.of("Masc", "Fem", "Neut")) {
                    String adapted = tag.replaceFirst(":(Masc|Fem|Neut):", ":" + gender + ":");
                    if (!adapted.equals(tag)) {
                        String[] alternatives = synthesize(synthesizer, replacement, adapted);
                        if (alternatives.length > 0) genderChanges.add(form);
                        replacements.addAll(Arrays.asList(alternatives));
                    }
                }
            } else {
                replacements.addAll(Arrays.asList(synthesized));
            }
        }
    }

    private static String[] synthesize(Synthesizer engine, String lemma, String tag) {
        if (engine == null) return new String[0];
        try { return engine.synthesize(new AnalyzedToken(lemma, tag, lemma), tag); }
        catch (IOException | IllegalArgumentException e) { return new String[0]; }
    }
    private static List<String> lines(String resource) throws IOException {
        try (var stream = LiteraryStyle.class.getResourceAsStream(resource)) {
            if (stream == null) return List.of();
            try (var reader = new BufferedReader(new InputStreamReader(stream, StandardCharsets.UTF_8))) {
                return reader.lines().map(String::trim).filter(s -> !s.isEmpty() && !s.startsWith("#")).toList();
            }
        }
    }
    private static String lower(String value) { return value.trim().toLowerCase(Locale.ROOT); }
    static String caseLike(String original, String replacement) {
        if (replacement.isEmpty() || original.isEmpty()) return replacement;
        if (original.equals(original.toUpperCase(Locale.ROOT))) return replacement.toUpperCase(Locale.ROOT);
        if (Character.isUpperCase(original.charAt(0))) return replacement.substring(0, 1).toUpperCase(Locale.ROOT) + replacement.substring(1);
        return replacement;
    }
    String exclusion(String text) { return exclusions.getOrDefault(lower(text), ""); }
    boolean contains(String text) { return forms.containsKey(lower(text)); }
    List<Map<String,Object>> check(String text) {
        var findings = new ArrayList<Map<String,Object>>();
        var matcher = WORD.matcher(text);
        while (matcher.find()) {
            String original = matcher.group(), word = lower(original);
            if (!forms.containsKey(word)) continue;
            var issue = new LinkedHashMap<String,Object>();
            issue.put("from", matcher.start());
            issue.put("to", matcher.end());
            issue.put("message", "Слово вне нейтральной литературной нормы. В диалоге или авторской речи может быть уместно."
                + (genderChanges.contains(word) ? " При замене проверьте согласование рода." : ""));
            issue.put("rule", "RU_NONSTANDARD");
            issue.put("spelling", false);
            issue.put("style", true);
            issue.put("replacements", forms.get(word).stream().filter(s -> !s.isBlank()).map(s -> caseLike(original, s)).distinct().limit(8).toList());
            findings.add(issue);
        }
        return findings;
    }
}
