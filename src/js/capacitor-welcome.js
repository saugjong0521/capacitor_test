import { SplashScreen } from '@capacitor/splash-screen';
import { BleClient } from '@capacitor-community/bluetooth-le';
import { Capacitor, registerPlugin } from '@capacitor/core';

// BLE Advertiser 플러그인 (Capacitor 5 방식)
const BleAdvertiser = registerPlugin('BleAdvertiser');

window.customElements.define(
  'capacitor-welcome',
  class extends HTMLElement {
    constructor() {
      super();

      SplashScreen.hide();

      const root = this.attachShadow({ mode: 'open' });

      root.innerHTML = `
    <style>
      /* 기존 스타일 그대로... */
      :host {
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol";
        display: block;
        width: 100%;
        height: 100%;
      }
      h1, h2, h3, h4, h5 {
        text-transform: uppercase;
      }
      .button {
        display: inline-block;
        padding: 10px 20px;
        background-color: #73B5F6;
        color: #fff;
        font-size: 0.9em;
        border: 0;
        border-radius: 8px;
        text-decoration: none;
        cursor: pointer;
        transition: all 0.3s;
        margin: 5px;
      }
      .button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .button:hover:not(:disabled) {
        opacity: 0.9;
        transform: translateY(-2px);
      }
      .button-bluetooth {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      }
      .button-advertise {
        background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
      }
      .button-scan {
        background: linear-gradient(135deg, #a8edea 0%, #fed6e3 100%);
        color: #333;
      }
      .button-stop {
        background-color: #dc3545;
      }
      .button-clear {
        background-color: #6c757d;
      }
      main {
        padding: 15px;
        max-width: 800px;
        margin: 0 auto;
      }
      main hr { 
        height: 1px; 
        background-color: #eee; 
        border: 0; 
        margin: 30px 0;
      }
      main h1 {
        font-size: 1.4em;
        text-transform: uppercase;
        letter-spacing: 1px;
      }
      main h2 {
        font-size: 1.1em;
        color: #333;
        margin-top: 20px;
      }
      main p {
        color: #333;
        line-height: 1.6;
      }
      
      #bluetooth-status, #advertise-status, #scan-adv-status {
        margin-top: 15px;
        padding: 15px;
        background-color: #f8f9fa;
        border-left: 4px solid #73B5F6;
        border-radius: 5px;
        font-size: 0.9em;
        color: #495057;
      }
      #bluetooth-status.scanning, #advertise-status.scanning, #scan-adv-status.scanning {
        background-color: #fff3cd;
        border-left-color: #ffc107;
        color: #856404;
      }
      #bluetooth-status.connected, #advertise-status.connected, #scan-adv-status.connected {
        background-color: #d4edda;
        border-left-color: #28a745;
        color: #155724;
      }
      #bluetooth-status.error, #advertise-status.error, #scan-adv-status.error {
        background-color: #f8d7da;
        border-left-color: #dc3545;
        color: #721c24;
      }
      
      #device-list, #adv-device-list {
        margin-top: 15px;
        max-height: 400px;
        overflow-y: auto;
      }
      .device-item {
        padding: 15px;
        margin: 10px 0;
        background: linear-gradient(135deg, #667eea22 0%, #764ba222 100%);
        border: 2px solid #667eea44;
        border-radius: 8px;
        cursor: pointer;
        transition: background 0.3s, border-color 0.3s, box-shadow 0.3s;
      }
      .device-item:hover {
        background: linear-gradient(135deg, #667eea33 0%, #764ba233 100%);
        border-color: #667eea;
        box-shadow: 0 4px 8px rgba(102, 126, 234, 0.2);
      }
      .device-item.highlight {
        background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
        border: 2px solid #fbbf24;
        animation: highlight-pulse 2s ease-in-out infinite;
      }
      @keyframes highlight-pulse {
        0%, 100% { border-color: #fbbf24; }
        50% { border-color: #f59e0b; }
      }
      .device-item strong {
        font-size: 1.1em;
        color: #333;
        display: block;
        margin-bottom: 5px;
      }
      .device-item small {
        color: #666;
        display: block;
        margin-top: 5px;
        font-size: 0.85em;
      }
      .device-id {
        font-family: monospace;
        font-size: 0.8em;
        color: #999;
      }
      .rssi-indicator {
        display: inline-block;
        padding: 2px 8px;
        background-color: #28a745;
        color: white;
        border-radius: 10px;
        font-size: 0.75em;
        margin-left: 8px;
      }
      .rssi-weak {
        background-color: #dc3545;
      }
      .rssi-medium {
        background-color: #ffc107;
      }
      .my-device-label {
        color: #f59e0b;
        font-weight: 600;
        margin-top: 8px;
        display: block;
      }
      .scan-count {
        text-align: center;
        padding: 10px;
        background: #e0f2fe;
        border-radius: 8px;
        margin: 10px 0;
        font-size: 0.9em;
        color: #0c4a6e;
        font-weight: 600;
      }
    </style>
    <div>
      <capacitor-welcome-titlebar>
        <h1>Capacitor BLE Test</h1>
      </capacitor-welcome-titlebar>
      <main>
        <h2>🔵 BLE Scanner (BleClient)</h2>
        <p>
          Scan for nearby Bluetooth devices (smartwatches, fitness bands, etc.)
          <br><small style="color: #666;">💡 Make sure Bluetooth is enabled on your phone.</small>
        </p>
        <p>
          <button class="button button-bluetooth" id="scan-bluetooth">
            🔍 Start Scanning
          </button>
          <button class="button button-stop" id="stop-scan" style="display:none;">
            ⏹️ Stop Scan
          </button>
        </p>
        
        <div id="bluetooth-status">
          Ready to scan. Tap "Start Scanning" button.
        </div>
        
        <div id="device-list"></div>

        <hr>

        <h2>⚙️ Settings</h2>
        <p>
          Configure your advertising prefix
          <br><small style="color: #666;">💡 Default: abcd1234 (8 characters)</small>
        </p>
        <p>
          <label for="prefix-input" style="display: block; margin-bottom: 8px; font-weight: 600;">Prefix:</label>
          <input 
            type="text" 
            id="prefix-input" 
            value="abcd1234" 
            maxlength="8"
            style="
              padding: 10px;
              border: 2px solid #73B5F6;
              border-radius: 8px;
              font-size: 1em;
              width: 200px;
              font-family: monospace;
            "
          />
          <span id="prefix-length" style="margin-left: 10px; color: #666; font-size: 0.9em;">8/8</span>
        </p>
        <div id="prefix-status" style="margin-top: 10px; padding: 10px; background-color: #e3f2fd; border-left: 4px solid #2196F3; border-radius: 5px; font-size: 0.9em; color: #1565C0;">
          Current prefix: <strong>abcd1234</strong>
        </div>

        <hr>

        <h2>📡 BLE Advertiser (Send Signal)</h2>
        <p>
          Make your phone broadcast as a Bluetooth device!
          <br><small style="color: #666;">💡 Broadcasting with protocol: prefix + state (open/close)</small>
        </p>
        <p>
          <button class="button button-advertise" id="start-advertising-open">
            📡 Broadcast OPEN
          </button>
          <button class="button button-advertise" id="start-advertising-close" style="margin-left: 10px;">
            📡 Broadcast CLOSE
          </button>
          <button class="button button-stop" id="stop-advertising" style="display:none;">
            ⏹️ Stop Broadcasting
          </button>
        </p>
        
        <div id="advertise-status">
          Ready to broadcast. Tap "Broadcast OPEN" or "Broadcast CLOSE" button.
        </div>

        <hr>

        <h2>🔍 BLE Advertiser Scanner (Test Your Signal)</h2>
        <p>
          Scan for BLE advertisements including your own!
          <br><small style="color: #666;">🎯 Your advertising signal will be highlighted in yellow. Devices shown in discovery order.</small>
        </p>
        <p>
          <button class="button button-scan" id="start-adv-scan">
            🔍 Start Adv Scan
          </button>
          <button class="button button-stop" id="stop-adv-scan" style="display:none;">
            ⏹️ Stop Scan
          </button>
          <button class="button button-clear" id="clear-adv-devices">
            🗑️ Clear
          </button>
        </p>
        
        <div id="scan-adv-status">
          Ready to scan advertisements. Tap "Start Adv Scan" button.
        </div>

        <div id="scan-count" class="scan-count" style="display:none;">
          Found <strong>0</strong> devices
        </div>
        
        <div id="adv-device-list"></div>

      </main>
    </div>
    `;
    }

    connectedCallback() {
      const self = this;
      let isScanning = false;
      let isAdvertising = false;
      let isAdvScanning = false;
      let discoveredDevices = new Map();
      let advDevices = new Map();
      
      // UI 업데이트 쓰로틀링
      let advScanUpdateTimer = null;
      const ADV_SCAN_UPDATE_INTERVAL = 500;
      
      // 발견 순서 저장
      let deviceOrder = [];
      
      // 🆕 프리픽스 관리
      let currentPrefix = 'abcd1234';

      // ========== 프리픽스 입력 관리 ==========
      const prefixInput = self.shadowRoot.querySelector('#prefix-input');
      const prefixLength = self.shadowRoot.querySelector('#prefix-length');
      const prefixStatus = self.shadowRoot.querySelector('#prefix-status');
      
      prefixInput.addEventListener('input', function(e) {
        let value = e.target.value;
        
        // 영문자, 숫자만 허용
        value = value.replace(/[^a-zA-Z0-9]/g, '');
        
        // 8글자 제한
        if (value.length > 8) {
          value = value.substring(0, 8);
        }
        
        e.target.value = value;
        prefixLength.textContent = `${value.length}/8`;
        
        // 8글자일 때만 업데이트
        if (value.length === 8) {
          currentPrefix = value;
          prefixStatus.innerHTML = `Current prefix: <strong>${currentPrefix}</strong>`;
          prefixStatus.style.backgroundColor = '#d4edda';
          prefixStatus.style.borderLeftColor = '#28a745';
          prefixStatus.style.color = '#155724';
        } else {
          prefixStatus.innerHTML = `⚠️ Prefix must be exactly 8 characters (current: ${value.length})`;
          prefixStatus.style.backgroundColor = '#fff3cd';
          prefixStatus.style.borderLeftColor = '#ffc107';
          prefixStatus.style.color = '#856404';
        }
      });

      // ========== BLE Client 스캔 기능 ==========
      async function initializeBluetooth() {
        try {
          await BleClient.initialize();
          console.log('Bluetooth initialized');
          return true;
        } catch (error) {
          console.error('Failed to initialize Bluetooth:', error);
          updateStatus('Failed to initialize Bluetooth: ' + error.message, 'error');
          return false;
        }
      }

      function updateStatus(message, type = '') {
        const statusDiv = self.shadowRoot.querySelector('#bluetooth-status');
        statusDiv.textContent = message;
        statusDiv.className = type;
      }

      function updateAdvertiseStatus(message, type = '') {
        const statusDiv = self.shadowRoot.querySelector('#advertise-status');
        statusDiv.textContent = message;
        statusDiv.className = type;
      }

      function updateAdvScanStatus(message, type = '') {
        const statusDiv = self.shadowRoot.querySelector('#scan-adv-status');
        statusDiv.textContent = message;
        statusDiv.className = type;
      }

      function getRssiClass(rssi) {
        if (rssi > -60) return 'rssi-indicator';
        if (rssi > -80) return 'rssi-indicator rssi-medium';
        return 'rssi-indicator rssi-weak';
      }

      function getRssiText(rssi) {
        if (rssi > -60) return '📶 Strong';
        if (rssi > -80) return '📶 Medium';
        return '📶 Weak';
      }

      function updateDeviceList() {
        const deviceListDiv = self.shadowRoot.querySelector('#device-list');
        
        if (discoveredDevices.size === 0) {
          deviceListDiv.innerHTML = '<p style="color: #999; text-align: center;">No devices found yet...</p>';
          return;
        }

        deviceListDiv.innerHTML = Array.from(discoveredDevices.values())
          .sort((a, b) => (b.rssi || -100) - (a.rssi || -100))
          .map(device => `
            <div class="device-item" data-device-id="${device.deviceId}">
              <strong>${device.name || 'Unknown Device'}</strong>
              <span class="${getRssiClass(device.rssi)}">${getRssiText(device.rssi)} (${device.rssi} dBm)</span>
              <div class="device-id">ID: ${device.deviceId}</div>
              ${device.uuids && device.uuids.length > 0 ? 
                `<small>Services: ${device.uuids.slice(0, 3).join(', ')}${device.uuids.length > 3 ? '...' : ''}</small>` : 
                '<small>No service UUIDs available</small>'
              }
            </div>
          `).join('');

        deviceListDiv.querySelectorAll('.device-item').forEach(item => {
          item.addEventListener('click', async function() {
            const deviceId = this.getAttribute('data-device-id');
            const device = discoveredDevices.get(deviceId);
            if (device) {
              await connectToDevice(device);
            }
          });
        });
      }

      async function connectToDevice(device) {
        updateStatus(`Connecting to ${device.name || device.deviceId}...`, 'scanning');
        
        try {
          if (isScanning) {
            await BleClient.stopLEScan();
            isScanning = false;
          }

          await BleClient.connect(device.deviceId, (deviceId) => {
            console.log('Device disconnected:', deviceId);
            updateStatus(`Disconnected from ${device.name || deviceId}`, '');
          });

          updateStatus(`✅ Connected to ${device.name || 'Unknown Device'}!`, 'connected');
          
          try {
            const services = await BleClient.getServices(device.deviceId);
            console.log('Available services:', services);
            
            let serviceInfo = services.map(s => s.uuid.substring(0, 8)).join(', ');
            updateStatus(
              `✅ Connected to ${device.name || 'Unknown Device'}!\nServices: ${serviceInfo}`, 
              'connected'
            );
          } catch (error) {
            console.error('Failed to get services:', error);
          }

        } catch (error) {
          console.error('Connection failed:', error);
          updateStatus(`Failed to connect: ${error.message}`, 'error');
        }
      }

      self.shadowRoot.querySelector('#scan-bluetooth').addEventListener('click', async function (e) {
        const scanButton = self.shadowRoot.querySelector('#scan-bluetooth');
        const stopButton = self.shadowRoot.querySelector('#stop-scan');
        
        const initialized = await initializeBluetooth();
        if (!initialized) return;

        try {
          await BleClient.requestEnable();
          
          updateStatus('🔍 Scanning for Bluetooth devices...', 'scanning');
          discoveredDevices.clear();
          
          scanButton.style.display = 'none';
          stopButton.style.display = 'inline-block';
          isScanning = true;

          await BleClient.requestLEScan(
            {},
            (result) => {
              console.log('Device found:', result);
              
              discoveredDevices.set(result.device.deviceId, {
                deviceId: result.device.deviceId,
                name: result.device.name || result.localName,
                rssi: result.rssi,
                uuids: result.uuids || []
              });
              
              updateDeviceList();
              updateStatus(`Found ${discoveredDevices.size} device(s)`, 'scanning');
            }
          );

          setTimeout(async () => {
            if (isScanning) {
              await stopScanning();
            }
          }, 10000);

        } catch (error) {
          console.error('Scan failed:', error);
          updateStatus('Scan failed: ' + error.message, 'error');
          scanButton.style.display = 'inline-block';
          stopButton.style.display = 'none';
          isScanning = false;
        }
      });

      self.shadowRoot.querySelector('#stop-scan').addEventListener('click', async function() {
        await stopScanning();
      });

      async function stopScanning() {
        const scanButton = self.shadowRoot.querySelector('#scan-bluetooth');
        const stopButton = self.shadowRoot.querySelector('#stop-scan');

        if (!isScanning) return;

        try {
          await BleClient.stopLEScan();
          isScanning = false;
          
          updateStatus(`Scan stopped. Found ${discoveredDevices.size} device(s).`, '');
          scanButton.style.display = 'inline-block';
          stopButton.style.display = 'none';
        } catch (error) {
          console.error('Failed to stop scan:', error);
          updateStatus('Failed to stop scan: ' + error.message, 'error');
        }
      }

      // ========== BLE Advertiser 기능 (프로토콜 기반) ==========
      
      const MANUFACTURER_ID = 0x0000; // Company ID 0x0000 사용
      
      // ASCII 문자열을 HEX로 변환
      function stringToHex(str) {
        let hex = '';
        for (let i = 0; i < str.length; i++) {
          const charCode = str.charCodeAt(i);
          hex += charCode.toString(16).padStart(2, '0');
        }
        return hex;
      }
      
      // 광고 시작 함수
      async function startAdvertisingWithState(state) {
        const startOpenBtn = self.shadowRoot.querySelector('#start-advertising-open');
        const startCloseBtn = self.shadowRoot.querySelector('#start-advertising-close');
        const stopBtn = self.shadowRoot.querySelector('#stop-advertising');
        
        try {
          if (!BleAdvertiser || typeof BleAdvertiser.startAdvertising !== 'function') {
            updateAdvertiseStatus('❌ Native plugin not available. Is the Android plugin registered and the app rebuilt?', 'error');
            console.error('BleAdvertiser plugin not available on this platform/runtime');
            return;
          }
          
          // 🆕 현재 프리픽스 사용
          const displayName = `${currentPrefix}-${state}`;
          const manufacturerData = stringToHex(displayName);
          
          console.log('=== Advertising Protocol ===');
          console.log('Prefix:', currentPrefix);
          console.log('Display Name:', displayName);
          console.log('Company ID: 0x0000');
          console.log('Manufacturer Data (HEX):', manufacturerData);
          console.log('Data size:', manufacturerData.length / 2, 'bytes');
          console.log('===========================');
          
          updateAdvertiseStatus(`📡 Starting advertising (${state.toUpperCase()})...`, 'scanning');

          const result = await BleAdvertiser.startAdvertising({
            deviceName: displayName,           // Display name: "prefix-open"
            manufacturerId: MANUFACTURER_ID,   // Company ID: 0x0000
            manufacturerData: manufacturerData // Data: HEX
          });

          isAdvertising = true;
          startOpenBtn.style.display = 'none';
          startCloseBtn.style.display = 'none';
          stopBtn.style.display = 'inline-block';
          
          updateAdvertiseStatus(`✅ Broadcasting ${state.toUpperCase()}! Name: ${displayName}`, 'connected');
          console.log('Advertising started:', result);

        } catch (error) {
          console.error('Advertising failed:', error);
          updateAdvertiseStatus(`❌ Failed: ${error}`, 'error');
        }
      }
      
      self.shadowRoot.querySelector('#start-advertising-open').addEventListener('click', async function() {
        await startAdvertisingWithState('open');
      });
      
      self.shadowRoot.querySelector('#start-advertising-close').addEventListener('click', async function() {
        await startAdvertisingWithState('close');
      });

      self.shadowRoot.querySelector('#stop-advertising').addEventListener('click', async function() {
        const startOpenBtn = self.shadowRoot.querySelector('#start-advertising-open');
        const startCloseBtn = self.shadowRoot.querySelector('#start-advertising-close');
        const stopBtn = self.shadowRoot.querySelector('#stop-advertising');

        try {
          if (!BleAdvertiser || typeof BleAdvertiser.stopAdvertising !== 'function') {
            updateAdvertiseStatus('❌ Native plugin not available to stop.', 'error');
            console.error('BleAdvertiser plugin not available on this platform/runtime');
            return;
          }
          const result = await BleAdvertiser.stopAdvertising();
          
          isAdvertising = false;
          startOpenBtn.style.display = 'inline-block';
          startCloseBtn.style.display = 'inline-block';
          stopBtn.style.display = 'none';
          
          updateAdvertiseStatus('⏹️ Broadcasting stopped', '');
          console.log('Advertising stopped:', result);

        } catch (error) {
          console.error('Stop failed:', error);
          updateAdvertiseStatus(`❌ Failed to stop: ${error}`, 'error');
        }
      });

      // ========== BLE Advertiser Scanner (정렬 없음, 발견 순서만) ==========
      
      async function setupAdvScanListeners() {
        try {
          await BleAdvertiser.addListener('deviceFound', (device) => {
            console.log('Adv device found:', device.address, 'RSSI:', device.rssi);
            
            // 새 기기 발견 시 순서 배열에 추가
            if (!advDevices.has(device.address)) {
              deviceOrder.push(device.address);
            }
            
            // 기기 정보 저장
            advDevices.set(device.address, device);
            
            // UI 업데이트는 쓰로틀링 (500ms)
            if (!advScanUpdateTimer) {
              advScanUpdateTimer = setTimeout(() => {
                updateAdvDeviceList();
                updateAdvScanStatus(`Found ${advDevices.size} device(s)`, 'scanning');
                advScanUpdateTimer = null;
              }, ADV_SCAN_UPDATE_INTERVAL);
            }
          });

          await BleAdvertiser.addListener('scanError', (error) => {
            console.error('Adv scan error:', error);
            updateAdvScanStatus(`❌ Scan error: ${error.error}`, 'error');
          });

          console.log('Adv scan listeners setup complete');
        } catch (error) {
          console.error('Failed to setup adv scan listeners:', error);
        }
      }

      function updateAdvDeviceList() {
        const deviceListDiv = self.shadowRoot.querySelector('#adv-device-list');
        const scanCountDiv = self.shadowRoot.querySelector('#scan-count');
        const count = advDevices.size;

        if (isAdvScanning) {
          scanCountDiv.style.display = 'block';
          scanCountDiv.querySelector('strong').textContent = count;
        }
        
        if (count === 0) {
          deviceListDiv.innerHTML = '<p style="color: #999; text-align: center;">No devices found yet...</p>';
          return;
        }

        // 🔒 발견 순서대로만 표시 (정렬 없음!)
        const sortedDevices = deviceOrder
          .filter(address => advDevices.has(address))
          .map(address => advDevices.get(address));
        
        deviceListDiv.innerHTML = sortedDevices.map(device => {
          // 🎯 프로토콜 감지 로직 (동적 프리픽스)
          let isMyDevice = false;
          let detectionMethod = '';
          let detectedState = '';
          let detectedPrefix = '';
          
          // 방법 1: Display Name으로 확인
          if (device.name) {
            const nameLower = device.name.toLowerCase();
            const nameMatch = nameLower.match(/^([a-z0-9]{8})-(open|close)$/);
            
            if (nameMatch) {
              detectedPrefix = nameMatch[1];
              const state = nameMatch[2];
              
              // 현재 설정된 프리픽스와 일치하는지 확인
              if (detectedPrefix.toLowerCase() === currentPrefix.toLowerCase()) {
                isMyDevice = true;
                detectionMethod = 'Device Name';
                detectedState = state.toUpperCase();
              }
            }
          }
          
          // 방법 2: Manufacturer Data로 확인 (Company ID 0x0000)
          if (!isMyDevice && device.manufacturerData) {
            const mfgEntries = Object.entries(device.manufacturerData);
            for (const [id, data] of mfgEntries) {
              if (id === '0') { // Company ID 0x0000
                const dataLower = data.toLowerCase();
                
                // HEX 디코딩 시도
                try {
                  let decodedStr = '';
                  for (let i = 0; i < dataLower.length; i += 2) {
                    const charCode = parseInt(dataLower.substr(i, 2), 16);
                    decodedStr += String.fromCharCode(charCode);
                  }
                  
                  const dataMatch = decodedStr.toLowerCase().match(/^([a-z0-9]{8})-(open|close)$/);
                  if (dataMatch) {
                    detectedPrefix = dataMatch[1];
                    const state = dataMatch[2];
                    
                    // 현재 설정된 프리픽스와 일치하는지 확인
                    if (detectedPrefix.toLowerCase() === currentPrefix.toLowerCase()) {
                      isMyDevice = true;
                      detectionMethod = 'Manufacturer Data';
                      detectedState = state.toUpperCase();
                      break;
                    }
                  }
                } catch (e) {
                  // HEX 디코딩 실패 무시
                }
              }
            }
          }
          
          const highlightClass = isMyDevice ? 'highlight' : '';
          
          let manufacturerInfo = '';
          if (device.manufacturerData) {
            const mfgEntries = Object.entries(device.manufacturerData);
            if (mfgEntries.length > 0) {
              manufacturerInfo = mfgEntries.map(([id, data]) => {
                const companyId = id === '0' ? '0x0000' : `0x${parseInt(id).toString(16).padStart(4, '0')}`;
                return `Company ${companyId}: ${data}`;
              }).join(', ');
            }
          }

          return `
            <div class="device-item ${highlightClass}">
              <strong>${isMyDevice ? '🎯 ' : ''}${device.name || 'Unknown Device'}</strong>
              <span class="${getRssiClass(device.rssi)}">${getRssiText(device.rssi)} (${device.rssi} dBm)</span>
              <div class="device-id">Address: ${device.address}</div>
              ${device.serviceUuids && device.serviceUuids.length > 0 ? 
                `<small>Service UUIDs: ${device.serviceUuids.join(', ')}</small>` : 
                '<small style="color: #999;">No service UUIDs</small>'
              }
              ${manufacturerInfo ? `<small>Manufacturer: ${manufacturerInfo}</small>` : ''}
              ${isMyDevice ? `<span class="my-device-label">✨ This is YOUR signal! Prefix: ${detectedPrefix} | State: ${detectedState} (Found by: ${detectionMethod})</span>` : ''}
            </div>
          `;
        }).join('');
      }

      // Adv Scan 시작
      self.shadowRoot.querySelector('#start-adv-scan').addEventListener('click', async function() {
        const startBtn = self.shadowRoot.querySelector('#start-adv-scan');
        const stopBtn = self.shadowRoot.querySelector('#stop-adv-scan');

        try {
          if (!BleAdvertiser || typeof BleAdvertiser.startScanning !== 'function') {
            updateAdvScanStatus('❌ BleAdvertiser scanning not available. Make sure plugin is updated.', 'error');
            return;
          }

          if (!isAdvScanning) {
            await setupAdvScanListeners();
          }

          updateAdvScanStatus('🔍 Scanning for BLE advertisements...', 'scanning');
          advDevices.clear();
          deviceOrder = [];
          updateAdvDeviceList();

          const result = await BleAdvertiser.startScanning();
          
          isAdvScanning = true;
          startBtn.style.display = 'none';
          stopBtn.style.display = 'inline-block';
          
          console.log('Adv scanning started:', result);

        } catch (error) {
          console.error('Adv scan failed:', error);
          updateAdvScanStatus(`❌ Failed to start scan: ${error}`, 'error');
        }
      });

      // Adv Scan 중지
      self.shadowRoot.querySelector('#stop-adv-scan').addEventListener('click', async function() {
        const startBtn = self.shadowRoot.querySelector('#start-adv-scan');
        const stopBtn = self.shadowRoot.querySelector('#stop-adv-scan');

        try {
          if (advScanUpdateTimer) {
            clearTimeout(advScanUpdateTimer);
            advScanUpdateTimer = null;
          }
          
          const result = await BleAdvertiser.stopScanning();
          
          isAdvScanning = false;
          startBtn.style.display = 'inline-block';
          stopBtn.style.display = 'none';
          
          updateAdvDeviceList();
          updateAdvScanStatus(`⏹️ Scan stopped. Found ${advDevices.size} device(s).`, '');
          console.log('Adv scanning stopped:', result);

        } catch (error) {
          console.error('Stop adv scan failed:', error);
          updateAdvScanStatus(`❌ Failed to stop: ${error}`, 'error');
        }
      });

      // Clear 버튼
      self.shadowRoot.querySelector('#clear-adv-devices').addEventListener('click', function() {
        advDevices.clear();
        deviceOrder = [];
        updateAdvDeviceList();
        updateAdvScanStatus('Device list cleared.', '');
      });
    }
  },
);

window.customElements.define(
  'capacitor-welcome-titlebar',
  class extends HTMLElement {
    constructor() {
      super();
      const root = this.attachShadow({ mode: 'open' });
      root.innerHTML = `
    <style>
      :host {
        position: relative;
        display: block;
        padding: 15px 15px 15px 15px;
        text-align: center;
        background-color: #73B5F6;
      }
      ::slotted(h1) {
        margin: 0;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol";
        font-size: 0.9em;
        font-weight: 600;
        color: #fff;
      }
    </style>
    <slot></slot>
    `;
    }
  },
);