package com.laeth.masbahati;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.util.Base64;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;

/**
 * «الأذان»: the app works out the prayer times and hands the coming ones here; each one is an exact
 * alarm that plays the adhan (AdhanService), also with the app closed. Kept after a restart (AdhanReceiver).
 */
@CapacitorPlugin(name = "Adhan")
public class AdhanPlugin extends Plugin {

    static final String PREFS = "masbahati_adhan";
    static final int MAX = 60;

    static SharedPreferences prefs(Context ctx) {
        return ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static File soundFile(Context ctx) {
        return new File(ctx.getFilesDir(), "adhan_audio");
    }

    /** items: [{ at (ms), title, text }]; whenSilent: the chosen adhan is heard with the phone on silent too. */
    @PluginMethod
    public void schedule(PluginCall call) {
        JSArray items = call.getArray("items", new JSArray());
        prefs(getContext()).edit().putString("items", items.toString())
            .putBoolean("whenSilent", call.getBoolean("whenSilent", true)).apply();
        reschedule(getContext());
        call.resolve();
    }

    /** Sets every alarm again from the saved list (only the ones still to come). */
    static void reschedule(Context ctx) {
        SharedPreferences p = prefs(ctx);
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        int old = p.getInt("count", MAX);
        for (int i = 0; i < Math.max(old, MAX); i++) {
            PendingIntent pi = PendingIntent.getBroadcast(ctx, 9000 + i, new Intent(ctx, AdhanReceiver.class).setAction(AdhanReceiver.ACTION),
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_NO_CREATE);
            if (pi != null) { am.cancel(pi); pi.cancel(); }
        }
        JSONArray items;
        try { items = new JSONArray(p.getString("items", "[]")); } catch (Exception e) { items = new JSONArray(); }
        long now = System.currentTimeMillis();
        boolean exact = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms();
        int n = 0;
        for (int i = 0; i < items.length() && n < MAX; i++) {
            JSONObject it = items.optJSONObject(i);
            if (it == null) continue;
            long at = it.optLong("at", 0);
            if (at <= now) continue;
            Intent in = new Intent(ctx, AdhanReceiver.class).setAction(AdhanReceiver.ACTION)
                .putExtra("title", it.optString("title", "الأذان"))
                .putExtra("text", it.optString("text", ""))
                .putExtra("at", at);
            PendingIntent pi = PendingIntent.getBroadcast(ctx, 9000 + n, in, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            try {
                if (exact) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
                else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
            } catch (SecurityException e) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
            }
            n++;
        }
        p.edit().putInt("count", n).apply();
    }

    /** The person's own adhan recording (base64 of the file). */
    @PluginMethod
    public void setSound(PluginCall call) {
        String data = call.getString("data", "");
        try {
            byte[] bytes = Base64.decode(data, Base64.DEFAULT);
            try (FileOutputStream out = new FileOutputStream(soundFile(getContext()))) {
                out.write(bytes);
            }
            call.resolve();
        } catch (Exception e) {
            call.reject("failed");
        }
    }

    @PluginMethod
    public void clearSound(PluginCall call) {
        //noinspection ResultOfMethodCallIgnored
        soundFile(getContext()).delete();
        call.resolve();
    }

    /** Plays the adhan now (to try it). */
    @PluginMethod
    public void test(PluginCall call) {
        Intent i = new Intent(getContext(), AdhanService.class)
            .putExtra("title", call.getString("title", "الأذان"))
            .putExtra("text", call.getString("text", ""))
            .putExtra("test", true);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) getContext().startForegroundService(i);
            else getContext().startService(i);
        } catch (Exception ignored) { }
        call.resolve();
    }

    @PluginMethod
    public void stop(PluginCall call) {
        getContext().stopService(new Intent(getContext(), AdhanService.class));
        call.resolve();
    }

    @PluginMethod
    public void status(PluginCall call) {
        JSObject r = new JSObject();
        AlarmManager am = (AlarmManager) getContext().getSystemService(Context.ALARM_SERVICE);
        r.put("exact", Build.VERSION.SDK_INT < 31 || (am != null && am.canScheduleExactAlarms()));
        r.put("scheduled", prefs(getContext()).getInt("count", 0));
        r.put("hasSound", soundFile(getContext()).exists());
        call.resolve(r);
    }
}
