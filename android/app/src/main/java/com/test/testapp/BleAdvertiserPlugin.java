package com.test.testapp;

import android.Manifest;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothManager;
import android.bluetooth.le.AdvertiseCallback;
import android.bluetooth.le.AdvertiseData;
import android.bluetooth.le.AdvertiseSettings;
import android.bluetooth.le.BluetoothLeAdvertiser;
import android.content.Context;
import android.os.ParcelUuid;
import android.util.Log;

import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.util.UUID;

@CapacitorPlugin(
    name = "BleAdvertiser",
    permissions = {
        @Permission(strings = { Manifest.permission.BLUETOOTH_ADVERTISE }, alias = "bluetoothAdvertise"),
        @Permission(strings = { Manifest.permission.BLUETOOTH_CONNECT }, alias = "bluetoothConnect")
    }
)
public class BleAdvertiserPlugin extends Plugin {
    private static final String TAG = "🔴 BleAdvertiser";
    private BluetoothLeAdvertiser advertiser;
    private AdvertiseCallback advertiseCallback;
    private PluginCall pendingCall;
    
    // 🆕 생성자 추가
    public BleAdvertiserPlugin() {
        Log.d(TAG, "==================== PLUGIN CREATED ====================");
    }
    
    // 🆕 load 메서드 추가
    @Override
    public void load() {
        super.load();
        Log.d(TAG, "==================== PLUGIN LOADED ====================");
    }

    private boolean ensurePermissions(PluginCall call) {
        PermissionState adv = getPermissionState("bluetoothAdvertise");
        PermissionState conn = getPermissionState("bluetoothConnect");
        if (adv != PermissionState.GRANTED || conn != PermissionState.GRANTED) {
            pendingCall = call;
            requestPermissionForAliases(new String[]{"bluetoothAdvertise", "bluetoothConnect"}, call, "permissionsCallback");
            return false;
        }
        return true;
    }

    @PermissionCallback
    private void permissionsCallback(PluginCall call) {
        PermissionState adv = getPermissionState("bluetoothAdvertise");
        PermissionState conn = getPermissionState("bluetoothConnect");
        if (adv == PermissionState.GRANTED && conn == PermissionState.GRANTED) {
            PluginCall saved = pendingCall != null ? pendingCall : call;
            pendingCall = null;
            if (saved != null) {
                startAdvertising(saved);
            }
        } else {
            if (pendingCall != null) {
                pendingCall.reject("Required Bluetooth permissions not granted");
                pendingCall = null;
            } else if (call != null) {
                call.reject("Required Bluetooth permissions not granted");
            }
        }
    }

    @PluginMethod
    public void startAdvertising(PluginCall call) {
        Log.d(TAG, "==================== START ADVERTISING CALLED ====================");
        if (!ensurePermissions(call)) {
            return;
        }

        String serviceUuid = call.getString("serviceUuid", "0000180A-0000-1000-8000-00805F9B34FB");
        int manufacturerId = call.getInt("manufacturerId", 0x004C);
        String manufacturerDataHex = call.getString("manufacturerData", "0102030405");

        Context context = getContext();
        BluetoothManager bluetoothManager = (BluetoothManager) context.getSystemService(Context.BLUETOOTH_SERVICE);
        BluetoothAdapter bluetoothAdapter = bluetoothManager.getAdapter();

        if (bluetoothAdapter == null || !bluetoothAdapter.isEnabled()) {
            call.reject("Bluetooth is not available or not enabled");
            return;
        }

        advertiser = bluetoothAdapter.getBluetoothLeAdvertiser();
        if (advertiser == null) {
            call.reject("BLE Advertising not supported on this device");
            return;
        }

        AdvertiseSettings settings = new AdvertiseSettings.Builder()
            .setAdvertiseMode(AdvertiseSettings.ADVERTISE_MODE_LOW_LATENCY)
            .setTxPowerLevel(AdvertiseSettings.ADVERTISE_TX_POWER_HIGH)
            .setConnectable(false)
            .setTimeout(0)
            .build();

        byte[] manufacturerData = hexStringToByteArray(manufacturerDataHex);

        AdvertiseData.Builder dataBuilder = new AdvertiseData.Builder()
            .setIncludeDeviceName(false)
            .setIncludeTxPowerLevel(false);

        try {
            UUID uuid = UUID.fromString(serviceUuid);
            dataBuilder.addServiceUuid(new ParcelUuid(uuid));
        } catch (IllegalArgumentException e) {
            Log.w(TAG, "Invalid UUID format");
        }

        if (manufacturerData.length > 0) {
            dataBuilder.addManufacturerData(manufacturerId, manufacturerData);
        }

        AdvertiseData data = dataBuilder.build();

        advertiseCallback = new AdvertiseCallback() {
            @Override
            public void onStartSuccess(AdvertiseSettings settingsInEffect) {
                Log.d(TAG, "Advertising started successfully");
                JSObject ret = new JSObject();
                ret.put("success", true);
                ret.put("message", "Advertising started");
                call.resolve(ret);
            }

            @Override
            public void onStartFailure(int errorCode) {
                Log.e(TAG, "Advertising failed: " + errorCode);
                call.reject("Advertising failed: " + getErrorMessage(errorCode));
            }
        };

        try {
            advertiser.startAdvertising(settings, data, advertiseCallback);
        } catch (SecurityException se) {
            Log.e(TAG, "SecurityException starting advertising", se);
            call.reject("Missing or denied BLUETOOTH_ADVERTISE permission");
        }
    }

    @PluginMethod
    public void stopAdvertising(PluginCall call) {
        if (advertiser != null && advertiseCallback != null) {
            advertiser.stopAdvertising(advertiseCallback);
            Log.d(TAG, "Advertising stopped");
            
            JSObject ret = new JSObject();
            ret.put("success", true);
            ret.put("message", "Advertising stopped");
            call.resolve(ret);
        } else {
            call.reject("No active advertising session");
        }
    }

    @PluginMethod
    public void checkPermissions(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("bluetoothAdvertise", getPermissionState("bluetoothAdvertise").toString());
        ret.put("bluetoothConnect", getPermissionState("bluetoothConnect").toString());
        call.resolve(ret);
    }

    @PluginMethod
    public void requestPermissions(PluginCall call) {
        pendingCall = call;
        requestPermissionForAliases(new String[]{"bluetoothAdvertise", "bluetoothConnect"}, call, "permissionsCallback");
    }

    private byte[] hexStringToByteArray(String s) {
        int len = s.length();
        byte[] data = new byte[len / 2];
        for (int i = 0; i < len; i += 2) {
            data[i / 2] = (byte) ((Character.digit(s.charAt(i), 16) << 4)
                + Character.digit(s.charAt(i + 1), 16));
        }
        return data;
    }

    private String getErrorMessage(int errorCode) {
        switch (errorCode) {
            case AdvertiseCallback.ADVERTISE_FAILED_DATA_TOO_LARGE:
                return "Data too large";
            case AdvertiseCallback.ADVERTISE_FAILED_TOO_MANY_ADVERTISERS:
                return "Too many advertisers";
            case AdvertiseCallback.ADVERTISE_FAILED_ALREADY_STARTED:
                return "Already started";
            case AdvertiseCallback.ADVERTISE_FAILED_INTERNAL_ERROR:
                return "Internal error";
            case AdvertiseCallback.ADVERTISE_FAILED_FEATURE_UNSUPPORTED:
                return "Feature unsupported";
            default:
                return "Unknown error: " + errorCode;
        }
    }
}