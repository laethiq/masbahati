package com.laeth.masbahati;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * Counting by voice (same rules as src/core/voice.js): the recogniser gives a growing
 * transcript; every time the current dhikr appears in it once more, that is one tasbih.
 */
final class VoiceMatcher {

    private static final Pattern DIACRITICS = Pattern.compile("[\\u064B-\\u065F\\u0670\\u06D6-\\u06ED\\u0640]");
    private static final Pattern ALEF = Pattern.compile("[\\u0623\\u0625\\u0622\\u0671]");
    private static final Pattern YEH = Pattern.compile("[\\u0649\\u0626]");
    private static final Pattern NOT_LETTER = Pattern.compile("[^\\u0621-\\u064A0-9\\s]");
    private static final Pattern SPACES = Pattern.compile("\\s+");

    /** Plain letters only: no tashkeel, one alef, ه for ة, ي for ى. */
    static String normalize(String text) {
        if (text == null) return "";
        String s = DIACRITICS.matcher(text).replaceAll("");
        s = ALEF.matcher(s).replaceAll("ا");
        s = s.replace('ة', 'ه');
        s = YEH.matcher(s).replaceAll("ي");
        s = s.replace('ؤ', 'و');
        s = NOT_LETTER.matcher(s).replaceAll(" ");
        return SPACES.matcher(s).replaceAll(" ").trim();
    }

    /** What to listen for: the dhikr (its first three words when longer), spaces removed. */
    static String key(String text) {
        String n = normalize(text);
        if (n.isEmpty()) return "";
        String[] words = n.split(" ");
        int take = words.length > 3 ? 3 : words.length;
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < take; i++) b.append(words[i]);
        return b.toString();
    }

    /** How many times key was said in the transcript. */
    static int count(String transcript, String key) {
        if (key == null || key.isEmpty()) return 0;
        String s = normalize(transcript).replace(" ", "");
        int n = 0;
        int at = s.indexOf(key);
        while (at >= 0) {
            n++;
            at = s.indexOf(key, at + key.length());
        }
        return n;
    }

    /** Remembers what was already counted in each piece of speech, per dhikr. */
    private final Map<String, Integer> applied = new LinkedHashMap<String, Integer>() {
        @Override
        protected boolean removeEldestEntry(Map.Entry<String, Integer> eldest) {
            return size() > 200;
        }
    };

    /** New matches of key in this piece of speech since last time. */
    int feed(String seg, String transcript, String key) {
        String id = seg + "|" + key;
        int n = count(transcript, key);
        Integer before = applied.get(id);
        int b = before == null ? 0 : before;
        if (n <= b) return 0;
        applied.put(id, n);
        return n - b;
    }
}
