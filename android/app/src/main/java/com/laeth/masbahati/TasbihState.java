package com.laeth.masbahati;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * The session the app handed over (SharedPreferences "masbahati_floating"), counted outside the app:
 * by the floating bubble and by voice with the screen off. Same rules as the app: move to the next
 * dhikr at its target, start again after the last. Taps are kept in "pending" until the app takes them.
 */
final class TasbihState {

    private TasbihState() {}

    static JSONArray items(SharedPreferences p) {
        try {
            return new JSONArray(p.getString("items", "[]"));
        } catch (Exception e) {
            return new JSONArray();
        }
    }

    /** {index, count}, kept inside the session. */
    static int[] position(SharedPreferences p, JSONArray items) {
        int index = p.getInt("index", 0);
        int count = p.getInt("count", 0);
        if (index < 0 || index >= items.length()) return new int[] {0, 0};
        return new int[] {index, Math.max(0, count)};
    }

    static String currentText(Context ctx) {
        SharedPreferences p = FloatingPlugin.prefs(ctx);
        JSONArray items = items(p);
        JSONObject it = items.optJSONObject(position(p, items)[0]);
        return it == null ? "" : it.optString("text", "");
    }

    /** Target of a dhikr, or -1 for «بلا حد». */
    static int target(JSONArray items, int index) {
        JSONObject it = items.optJSONObject(index);
        return it == null ? -1 : it.optInt("target", -1);
    }

    /** One tasbih. Returns true at a milestone (dhikr finished, or every 33 in «بلا حد»). */
    static boolean tap(Context ctx) {
        SharedPreferences p = FloatingPlugin.prefs(ctx);
        JSONArray items = items(p);
        if (items.length() == 0) return false;
        int[] pos = position(p, items);
        int index = pos[0];
        int count = pos[1] + 1;
        boolean big = false;
        int t = target(items, index);
        if (t > 0 && count >= t) {
            big = true;
            count = 0;
            index = index + 1 < items.length() ? index + 1 : 0;
        } else if (t <= 0 && count % 33 == 0) {
            big = true;
        }
        p.edit().putInt("index", index).putInt("count", count).putInt("pending", p.getInt("pending", 0) + 1).apply();
        return big;
    }

    /** "dhikr · 12 / 33" for the notification. */
    static String summary(Context ctx) {
        SharedPreferences p = FloatingPlugin.prefs(ctx);
        JSONArray items = items(p);
        int[] pos = position(p, items);
        JSONObject it = items.optJSONObject(pos[0]);
        if (it == null) return "";
        int t = target(items, pos[0]);
        return it.optString("text", "") + " · " + (t > 0 ? "\u2066" + pos[1] + " / " + t + "\u2069" : String.valueOf(pos[1]));
    }

    static boolean vibrateOn(Context ctx) {
        return FloatingPlugin.prefs(ctx).getBoolean("vibrate", true);
    }

    /** The app's «الصوت» setting and its tap sound («صوت الضغطة»). */
    static boolean soundOn(Context ctx) {
        return FloatingPlugin.prefs(ctx).getBoolean("sound", false);
    }

    static String tapSound(Context ctx) {
        return FloatingPlugin.prefs(ctx).getString("tapSound", "wood");
    }

    /** Whether the next tap finishes the dhikr being counted. */
    static boolean nextTapEndsDhikr(SharedPreferences p) {
        JSONArray items = items(p);
        int[] pos = position(p, items);
        int t = target(items, pos[0]);
        return t > 0 && pos[1] + 1 >= t;
    }

    /** Whether the next tap finishes the whole session (its last dhikr reaches its target). */
    static boolean nextTapEndsSession(SharedPreferences p) {
        JSONArray items = items(p);
        return position(p, items)[0] == items.length() - 1 && nextTapEndsDhikr(p);
    }

    /** What is said when the dhikr being counted is finished: the one after it, or the end («ذكّرني بالذكر الجاي»). */
    static String sayAfter(SharedPreferences p) {
        JSONArray items = items(p);
        int next = position(p, items)[0] + 1;
        if (next >= items.length()) return p.getString("endSay", "");
        JSONObject it = items.optJSONObject(next);
        return it == null ? "" : it.optString("say", it.optString("text", ""));
    }

    static void buzz(Context ctx, boolean big) {
        Vibrator v;
        if (Build.VERSION.SDK_INT >= 31) {
            VibratorManager vm = (VibratorManager) ctx.getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
            v = vm == null ? null : vm.getDefaultVibrator();
        } else {
            v = (Vibrator) ctx.getSystemService(Context.VIBRATOR_SERVICE);
        }
        if (v == null || !v.hasVibrator()) return;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            v.vibrate(big
                ? VibrationEffect.createWaveform(new long[] {0, 60, 70, 90}, -1)
                : VibrationEffect.createOneShot(22, VibrationEffect.DEFAULT_AMPLITUDE));
        } else {
            v.vibrate(big ? 160 : 22);
        }
    }
}
