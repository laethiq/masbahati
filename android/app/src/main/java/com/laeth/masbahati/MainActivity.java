package com.laeth.masbahati;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    private static boolean crashHook;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Keeps the last crash (the phone hides it), so the app can show it next time for a screenshot.
        if (!crashHook) {
            crashHook = true;
            final android.content.Context app = getApplicationContext();
            final Thread.UncaughtExceptionHandler prev = Thread.getDefaultUncaughtExceptionHandler();
            Thread.setDefaultUncaughtExceptionHandler((t, e) -> {
                try {
                    String s = android.util.Log.getStackTraceString(e);
                    if (s.length() > 1500) s = s.substring(0, 1500);
                    FloatingPlugin.prefs(app).edit().putString("lastCrash", new java.util.Date() + "\n" + s).commit();
                } catch (Throwable ignored) { }
                if (prev != null) prev.uncaughtException(t, e);
            });
        }
        registerPlugin(FloatingPlugin.class);
        registerPlugin(AdhanPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }
}
