package com.test.testapp;

import android.os.Bundle;
import android.util.Log;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private static final String TAG = "MyMainActivity";
    
    @Override
    public void onCreate(Bundle savedInstanceState) {
        Log.d(TAG, "onCreate started");
        // Register custom Capacitor plugins BEFORE Bridge initialization
        Log.d(TAG, "Registering BleAdvertiser");
        try {
            registerPlugin(BleAdvertiserPlugin.class);
            Log.d(TAG, "BleAdvertiser registered successfully!");
        } catch (Exception e) {
            Log.e(TAG, "Failed to register BleAdvertiser", e);
        }

        super.onCreate(savedInstanceState);
    }
}