package com.laeth.masbahati;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

/** An adhan alarm went off (start the adhan), or the phone restarted / the app was updated (set the alarms again). */
public class AdhanReceiver extends BroadcastReceiver {

    static final String ACTION = "com.laeth.masbahati.ADHAN";

    @Override
    public void onReceive(Context ctx, Intent intent) {
        String a = intent == null ? null : intent.getAction();
        if (ACTION.equals(a)) {
            // A late alarm (phone was off): no adhan more than 10 minutes after its time.
            long at = intent.getLongExtra("at", 0);
            if (at == 0 || System.currentTimeMillis() - at < 10 * 60 * 1000) {
                Intent s = new Intent(ctx, AdhanService.class)
                    .putExtra("title", intent.getStringExtra("title"))
                    .putExtra("text", intent.getStringExtra("text"));
                try {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) ctx.startForegroundService(s);
                    else ctx.startService(s);
                } catch (Exception ignored) { }
            }
        }
        AdhanPlugin.reschedule(ctx);
    }
}
