package com.test.testapp;

import android.Manifest;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothManager;
import android.bluetooth.le.AdvertiseCallback;
import android.bluetooth.le.AdvertiseData;
import android.bluetooth.le.AdvertiseSettings;
import android.bluetooth.le.BluetoothLeAdvertiser;
import android.bluetooth.le.BluetoothLeScanner;
import android.bluetooth.le.ScanCallback;
import android.bluetooth.le.ScanResult;
import android.bluetooth.le.ScanSettings;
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

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@CapacitorPlugin(
    name = "BleAdvertiser",
    permissions = {
        @Permission(strings = { Manifest.permission.BLUETOOTH_ADVERTISE }, alias = "bluetoothAdvertise"),
        @Permission(strings = { Manifest.permission.BLUETOOTH_CONNECT }, alias = "bluetoothConnect"),
        @Permission(strings = { Manifest.permission.BLUETOOTH_SCAN }, alias = "bluetoothScan"),
        @Permission(strings = { Manifest.permission.ACCESS_FINE_LOCATION }, alias = "location")
    }
)
public class BleAdvertiserPlugin extends Plugin {
    private static final String TAG = "🔴 BleAdvertiser";
    private BluetoothLeAdvertiser advertiser;
    private AdvertiseCallback advertiseCallback;
    private BluetoothLeScanner scanner;
    private ScanCallback scanCallback;
    private PluginCall pendingCall;
    private Map<String, ScanResult> scanResults = new HashMap<>();
    
    public BleAdvertiserPlugin() {
        Log.d(TAG, "==================== PLUGIN CREATED ====================");
    }
    
    @Override
    public void load() {
        super.load();
        Log.d(TAG, "==================== PLUGIN LOADED ====================");
    }

    private boolean ensureAdvertisePermissions(PluginCall call) {
        PermissionState adv = getPermissionState("bluetoothAdvertise");
        PermissionState conn = getPermissionState("bluetoothConnect");
        if (adv != PermissionState.GRANTED || conn != PermissionState.GRANTED) {
            pendingCall = call;
            requestPermissionForAliases(new String[]{"bluetoothAdvertise", "bluetoothConnect"}, call, "advertisePermissionsCallback");
            return false;
        }
        return true;
    }

    private boolean ensureScanPermissions(PluginCall call) {
        PermissionState scan = getPermissionState("bluetoothScan");
        PermissionState loc = getPermissionState("location");
        if (scan != PermissionState.GRANTED || loc != PermissionState.GRANTED) {
            pendingCall = call;
            requestPermissionForAliases(new String[]{"bluetoothScan", "location"}, call, "scanPermissionsCallback");
            return false;
        }
        return true;
    }

    @PermissionCallback
    private void advertisePermissionsCallback(PluginCall call) {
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

    @PermissionCallback
    private void scanPermissionsCallback(PluginCall call) {
        PermissionState scan = getPermissionState("bluetoothScan");
        PermissionState loc = getPermissionState("location");
        if (scan == PermissionState.GRANTED && loc == PermissionState.GRANTED) {
            PluginCall saved = pendingCall != null ? pendingCall : call;
            pendingCall = null;
            if (saved != null) {
                startScanning(saved);
            }
        } else {
            if (pendingCall != null) {
                pendingCall.reject("Required scan permissions not granted");
                pendingCall = null;
            } else if (call != null) {
                call.reject("Required scan permissions not granted");
            }
        }
    }

    @PluginMethod
    public void startAdvertising(PluginCall call) {
        Log.d(TAG, "==================== START ADVERTISING CALLED ====================");
        if (!ensureAdvertisePermissions(call)) {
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
            try {
                advertiser.stopAdvertising(advertiseCallback);
                Log.d(TAG, "Advertising stopped");
                
                JSObject ret = new JSObject();
                ret.put("success", true);
                ret.put("message", "Advertising stopped");
                call.resolve(ret);
            } catch (SecurityException se) {
                call.reject("Permission error stopping advertising");
            }
        } else {
            call.reject("No active advertising session");
        }
    }

    @PluginMethod
    public void startScanning(PluginCall call) {
        Log.d(TAG, "==================== START SCANNING CALLED ====================");
        if (!ensureScanPermissions(call)) {
            return;
        }

        Context context = getContext();
        BluetoothManager bluetoothManager = (BluetoothManager) context.getSystemService(Context.BLUETOOTH_SERVICE);
        BluetoothAdapter bluetoothAdapter = bluetoothManager.getAdapter();

        if (bluetoothAdapter == null || !bluetoothAdapter.isEnabled()) {
            call.reject("Bluetooth is not available or not enabled");
            return;
        }

        scanner = bluetoothAdapter.getBluetoothLeScanner();
        if (scanner == null) {
            call.reject("BLE Scanning not supported on this device");
            return;
        }

        scanResults.clear();

        ScanSettings settings = new ScanSettings.Builder()
            .setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY)
            .build();

        scanCallback = new ScanCallback() {
            @Override
            public void onScanResult(int callbackType, ScanResult result) {
                String deviceAddress = result.getDevice().getAddress();
                scanResults.put(deviceAddress, result);
                
                // 실시간으로 발견된 기기 알림
                JSObject device = parseDevice(result);
                notifyListeners("deviceFound", device);
                
                Log.d(TAG, "Device found: " + deviceAddress + " RSSI: " + result.getRssi());
            }

            @Override
            public void onBatchScanResults(List<ScanResult> results) {
                for (ScanResult result : results) {
                    String deviceAddress = result.getDevice().getAddress();
                    scanResults.put(deviceAddress, result);
                }
                Log.d(TAG, "Batch scan: " + results.size() + " devices");
            }

            @Override
            public void onScanFailed(int errorCode) {
                Log.e(TAG, "Scan failed: " + errorCode);
                JSObject error = new JSObject();
                error.put("error", "Scan failed: " + errorCode);
                notifyListeners("scanError", error);
            }
        };

        try {
            scanner.startScan(null, settings, scanCallback);
            Log.d(TAG, "Scanning started");
            
            JSObject ret = new JSObject();
            ret.put("success", true);
            ret.put("message", "Scanning started");
            call.resolve(ret);
        } catch (SecurityException se) {
            Log.e(TAG, "SecurityException starting scan", se);
            call.reject("Missing or denied BLUETOOTH_SCAN permission");
        }
    }

    @PluginMethod
    public void stopScanning(PluginCall call) {
        if (scanner != null && scanCallback != null) {
            try {
                scanner.stopScan(scanCallback);
                Log.d(TAG, "Scanning stopped");
                
                JSObject ret = new JSObject();
                ret.put("success", true);
                ret.put("message", "Scanning stopped");
                ret.put("devicesFound", scanResults.size());
                call.resolve(ret);
            } catch (SecurityException se) {
                call.reject("Permission error stopping scan");
            }
        } else {
            call.reject("No active scanning session");
        }
    }

    @PluginMethod
    public void getScanResults(PluginCall call) {
        try {
            JSONArray devices = new JSONArray();
            for (ScanResult result : scanResults.values()) {
                devices.put(parseDeviceToJSON(result));
            }
            
            JSObject ret = new JSObject();
            ret.put("devices", devices);
            ret.put("count", scanResults.size());
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Error getting scan results", e);
        }
    }

    @PluginMethod
    public void checkPermissions(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("bluetoothAdvertise", getPermissionState("bluetoothAdvertise").toString());
        ret.put("bluetoothConnect", getPermissionState("bluetoothConnect").toString());
        ret.put("bluetoothScan", getPermissionState("bluetoothScan").toString());
        ret.put("location", getPermissionState("location").toString());
        call.resolve(ret);
    }

    @PluginMethod
    public void requestPermissions(PluginCall call) {
        pendingCall = call;
        requestPermissionForAliases(
            new String[]{"bluetoothAdvertise", "bluetoothConnect", "bluetoothScan", "location"}, 
            call, 
            "allPermissionsCallback"
        );
    }

    @PermissionCallback
    private void allPermissionsCallback(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("bluetoothAdvertise", getPermissionState("bluetoothAdvertise").toString());
        ret.put("bluetoothConnect", getPermissionState("bluetoothConnect").toString());
        ret.put("bluetoothScan", getPermissionState("bluetoothScan").toString());
        ret.put("location", getPermissionState("location").toString());
        call.resolve(ret);
    }

    private JSObject parseDevice(ScanResult result) {
        JSObject device = new JSObject();
        device.put("address", result.getDevice().getAddress());
        device.put("rssi", result.getRssi());
        
        String name = null;
        try {
            name = result.getScanRecord() != null ? result.getScanRecord().getDeviceName() : null;
        } catch (SecurityException e) {
            Log.w(TAG, "Permission denied getting device name");
        }
        device.put("name", name != null ? name : "Unknown");

        // Service UUIDs
        if (result.getScanRecord() != null && result.getScanRecord().getServiceUuids() != null) {
            List<String> uuids = new ArrayList<>();
            for (ParcelUuid uuid : result.getScanRecord().getServiceUuids()) {
                uuids.add(uuid.toString());
            }
            device.put("serviceUuids", new JSONArray(uuids));
        }

        // Manufacturer Data
        if (result.getScanRecord() != null && result.getScanRecord().getManufacturerSpecificData() != null) {
            try {
                JSONObject mfgData = new JSONObject();
                android.util.SparseArray<byte[]> mfgArray = result.getScanRecord().getManufacturerSpecificData();
                for (int i = 0; i < mfgArray.size(); i++) {
                    int key = mfgArray.keyAt(i);
                    byte[] value = mfgArray.get(key);
                    mfgData.put(String.valueOf(key), byteArrayToHexString(value));
                }
                device.put("manufacturerData", mfgData);
            } catch (JSONException e) {
                Log.e(TAG, "Error parsing manufacturer data", e);
            }
        }

        return device;
    }

    private JSONObject parseDeviceToJSON(ScanResult result) throws JSONException {
        JSONObject device = new JSONObject();
        device.put("address", result.getDevice().getAddress());
        device.put("rssi", result.getRssi());
        
        String name = null;
        try {
            name = result.getScanRecord() != null ? result.getScanRecord().getDeviceName() : null;
        } catch (SecurityException e) {
            Log.w(TAG, "Permission denied getting device name");
        }
        device.put("name", name != null ? name : "Unknown");

        if (result.getScanRecord() != null && result.getScanRecord().getServiceUuids() != null) {
            JSONArray uuids = new JSONArray();
            for (ParcelUuid uuid : result.getScanRecord().getServiceUuids()) {
                uuids.put(uuid.toString());
            }
            device.put("serviceUuids", uuids);
        }

        if (result.getScanRecord() != null && result.getScanRecord().getManufacturerSpecificData() != null) {
            JSONObject mfgData = new JSONObject();
            android.util.SparseArray<byte[]> mfgArray = result.getScanRecord().getManufacturerSpecificData();
            for (int i = 0; i < mfgArray.size(); i++) {
                int key = mfgArray.keyAt(i);
                byte[] value = mfgArray.get(key);
                mfgData.put(String.valueOf(key), byteArrayToHexString(value));
            }
            device.put("manufacturerData", mfgData);
        }

        return device;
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

    private String byteArrayToHexString(byte[] bytes) {
        StringBuilder sb = new StringBuilder();
        for (byte b : bytes) {
            sb.append(String.format("%02X", b));
        }
        return sb.toString();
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