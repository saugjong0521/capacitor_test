//
//  BleAdvertiserPlugin.swift
//  App
//
//  Created by KimSeongJong on 11/5/25.
//

import Foundation
import Capacitor
import CoreBluetooth

@objc(BleAdvertiserPlugin)
public class BleAdvertiserPlugin: CAPPlugin, CBPeripheralManagerDelegate {
    
    private var peripheralManager: CBPeripheralManager?
    private var isAdvertising = false
    private var currentServiceUUID: CBUUID?
    
    // MARK: - Plugin Methods
    
    @objc func startAdvertising(_ call: CAPPluginCall) {
        guard let deviceName = call.getString("deviceName") else {
            call.reject("Device name is required")
            return
        }
        
        // 프리픽스-상태 형식 파싱 (예: "abcd1234-open")
        let components = deviceName.split(separator: "-")
        guard components.count == 2 else {
            call.reject("Invalid device name format. Expected: prefix-state")
            return
        }
        
        let prefix = String(components[0])
        let state = String(components[1])
        
        // Service UUID 생성 (128-bit)
        let serviceUUID = createServiceUUID(prefix: prefix, state: state)
        currentServiceUUID = serviceUUID
        
        // Peripheral Manager 초기화
        if peripheralManager == nil {
            peripheralManager = CBPeripheralManager(
                delegate: self,
                queue: nil,
                options: [CBPeripheralManagerOptionShowPowerAlertKey: true]
            )
        }
        
        // Bluetooth 상태 확인
        if peripheralManager?.state != .poweredOn {
            call.reject("Bluetooth is not powered on")
            return
        }
        
        // 광고 시작
        startBroadcasting(serviceUUID: serviceUUID, deviceName: deviceName)
        
        call.resolve([
            "success": true,
            "message": "Advertising started",
            "deviceName": deviceName,
            "serviceUUID": serviceUUID.uuidString
        ])
    }
    
    @objc func stopAdvertising(_ call: CAPPluginCall) {
        guard let manager = peripheralManager else {
            call.reject("Peripheral manager not initialized")
            return
        }
        
        if isAdvertising {
            manager.stopAdvertising()
            isAdvertising = false
            currentServiceUUID = nil
            
            call.resolve([
                "success": true,
                "message": "Advertising stopped"
            ])
        } else {
            call.resolve([
                "success": true,
                "message": "Already stopped"
            ])
        }
    }
    
    @objc func startScanning(_ call: CAPPluginCall) {
        // iOS에서는 BLE Central 스캔만 가능
        // Advertising 스캔은 Android만 지원
        call.reject("Advertising scan is only available on Android")
    }
    
    @objc func stopScanning(_ call: CAPPluginCall) {
        call.reject("Advertising scan is only available on Android")
    }
    
    // MARK: - Helper Methods
    
    private func createServiceUUID(prefix: String, state: String) -> CBUUID {
        // "abcd1234-open" → "61626364-3132-3334-2d6f-70656e000000"
        let fullString = "\(prefix)-\(state)"
        var hexString = ""
        
        // ASCII → HEX 변환
        for char in fullString {
            let ascii = char.asciiValue ?? 0
            hexString += String(format: "%02x", ascii)
        }
        
        // 128-bit UUID 형식으로 패딩 (16바이트 = 32 hex chars)
        while hexString.count < 32 {
            hexString += "00"
        }
        
        // UUID 형식으로 변환: "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
        let uuid = String(format: "%@-%@-%@-%@-%@",
                         String(hexString.prefix(8)),
                         String(hexString.dropFirst(8).prefix(4)),
                         String(hexString.dropFirst(12).prefix(4)),
                         String(hexString.dropFirst(16).prefix(4)),
                         String(hexString.dropFirst(20).prefix(12)))
        
        print("📡 Created Service UUID: \(uuid)")
        print("   From: \(fullString)")
        
        return CBUUID(string: uuid)
    }
    
    private func startBroadcasting(serviceUUID: CBUUID, deviceName: String) {
        guard let manager = peripheralManager else { return }
        
        // 이미 광고 중이면 중지
        if isAdvertising {
            manager.stopAdvertising()
        }
        
        // Service 추가
        let service = CBMutableService(type: serviceUUID, primary: true)
        manager.removeAllServices()
        manager.add(service)
        
        // 광고 데이터 설정
        let advertisementData: [String: Any] = [
            CBAdvertisementDataServiceUUIDsKey: [serviceUUID],
            CBAdvertisementDataLocalNameKey: deviceName
        ]
        
        // 광고 시작
        manager.startAdvertising(advertisementData)
        isAdvertising = true
        
        print("✅ Broadcasting started")
        print("   Service UUID: \(serviceUUID.uuidString)")
        print("   Device Name: \(deviceName)")
    }
    
    // MARK: - CBPeripheralManagerDelegate
    
    public func peripheralManagerDidUpdateState(_ peripheral: CBPeripheralManager) {
        switch peripheral.state {
        case .poweredOn:
            print("✅ Bluetooth powered on")
            notifyListeners("bluetoothStateChanged", data: ["state": "poweredOn"])
            
        case .poweredOff:
            print("❌ Bluetooth powered off")
            notifyListeners("bluetoothStateChanged", data: ["state": "poweredOff"])
            
        case .unauthorized:
            print("❌ Bluetooth unauthorized")
            notifyListeners("bluetoothStateChanged", data: ["state": "unauthorized"])
            
        case .unsupported:
            print("❌ Bluetooth unsupported")
            notifyListeners("bluetoothStateChanged", data: ["state": "unsupported"])
            
        default:
            print("⚠️ Bluetooth state: \(peripheral.state.rawValue)")
            notifyListeners("bluetoothStateChanged", data: ["state": "unknown"])
        }
    }
    
    public func peripheralManagerDidStartAdvertising(_ peripheral: CBPeripheralManager, error: Error?) {
        if let error = error {
            print("❌ Advertising failed: \(error.localizedDescription)")
            notifyListeners("advertisingError", data: ["error": error.localizedDescription])
            isAdvertising = false
        } else {
            print("✅ Advertising started successfully")
            notifyListeners("advertisingStarted", data: ["success": true])
        }
    }
    
    public func peripheralManager(_ peripheral: CBPeripheralManager, didAdd service: CBService, error: Error?) {
        if let error = error {
            print("❌ Service add failed: \(error.localizedDescription)")
        } else {
            print("✅ Service added: \(service.uuid.uuidString)")
        }
    }
}

