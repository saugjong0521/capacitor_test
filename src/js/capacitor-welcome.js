import { SplashScreen } from '@capacitor/splash-screen';
import { Camera } from '@capacitor/camera';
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
      .button-stop {
        background-color: #dc3545;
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
      
      #bluetooth-status, #advertise-status {
        margin-top: 15px;
        padding: 15px;
        background-color: #f8f9fa;
        border-left: 4px solid #73B5F6;
        border-radius: 5px;
        font-size: 0.9em;
        color: #495057;
      }
      #bluetooth-status.scanning, #advertise-status.scanning {
        background-color: #fff3cd;
        border-left-color: #ffc107;
        color: #856404;
      }
      #bluetooth-status.connected, #advertise-status.connected {
        background-color: #d4edda;
        border-left-color: #28a745;
        color: #155724;
      }
      #bluetooth-status.error, #advertise-status.error {
        background-color: #f8d7da;
        border-left-color: #dc3545;
        color: #721c24;
      }
      
      #device-list {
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
        transition: all 0.3s;
      }
      .device-item:hover {
        background: linear-gradient(135deg, #667eea33 0%, #764ba233 100%);
        border-color: #667eea;
        transform: translateY(-2px);
        box-shadow: 0 4px 8px rgba(102, 126, 234, 0.2);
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
    </style>
    <div>
      <capacitor-welcome-titlebar>
        <h1>Capacitor</h1>
      </capacitor-welcome-titlebar>
      <main>
        <p>
          Capacitor makes it easy to build powerful apps for the app stores, mobile web (Progressive Web Apps), and desktop, all
          with a single code base.
        </p>
        <h2>Getting Started</h2>
        <p>
          You'll probably need a UI framework to build a full-featured app. Might we recommend
          <a target="_blank" href="http://ionicframework.com/">Ionic</a>?
        </p>
        <p>
          Visit <a href="https://capacitorjs.com">capacitorjs.com</a> for information
          on using native features, building plugins, and more.
        </p>
        <a href="https://capacitorjs.com" target="_blank" class="button">Read more</a>
        
        <h2>Tiny Demo</h2>
        <p>
          This demo shows how to call Capacitor plugins. Say cheese!
        </p>
        <p>
          <button class="button" id="take-photo">📷 Take Photo</button>
        </p>
        <p>
          <img id="image" style="max-width: 100%; border-radius: 8px;">
        </p>

        <hr>

        <h2>🔵 Real Bluetooth Scanner</h2>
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

        <h2>📡 BLE Advertiser (Send Signal)</h2>
        <p>
          Make your phone broadcast as a Bluetooth device!
          <br><small style="color: #666;">💡 Other devices will be able to detect your phone.</small>
        </p>
        <p>
          <button class="button button-advertise" id="start-advertising">
            📡 Start Broadcasting
          </button>
          <button class="button button-stop" id="stop-advertising" style="display:none;">
            ⏹️ Stop Broadcasting
          </button>
        </p>
        
        <div id="advertise-status">
          Ready to broadcast. Tap "Start Broadcasting" button.
        </div>

      </main>
    </div>
    `;
    }

    connectedCallback() {
      const self = this;
      let isScanning = false;
      let isAdvertising = false;
      let discoveredDevices = new Map();

      // 카메라 버튼 (기존 코드 그대로)
      self.shadowRoot.querySelector('#take-photo').addEventListener('click', async function (e) {
        try {
          const photo = await Camera.getPhoto({
            resultType: 'uri',
          });

          const image = self.shadowRoot.querySelector('#image');
          if (!image) {
            return;
          }

          image.src = photo.webPath;
        } catch (e) {
          console.warn('User cancelled', e);
        }
      });

      // 블루투스 초기화 (기존 코드 그대로)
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

      // 상태 업데이트 함수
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

      // RSSI 신호 강도 표시 (기존 코드 그대로)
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

      // 기기 목록 업데이트 (기존 코드 그대로)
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

      // 기기 연결 (기존 코드 그대로)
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

      // 스캔 시작 버튼 (기존 코드 그대로)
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

      // 스캔 중지 버튼 (기존 코드 그대로)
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

      // ========== 🆕 BLE Advertiser 기능 ==========

      // Advertising 시작 버튼
      self.shadowRoot.querySelector('#start-advertising').addEventListener('click', async function() {
        const startBtn = self.shadowRoot.querySelector('#start-advertising');
        const stopBtn = self.shadowRoot.querySelector('#stop-advertising');

        try {
          if (!BleAdvertiser || typeof BleAdvertiser.startAdvertising !== 'function') {
            updateAdvertiseStatus('❌ Native plugin not available. Is the Android plugin registered and the app rebuilt?', 'error');
            console.error('BleAdvertiser plugin not available on this platform/runtime');
            return;
          }
          updateAdvertiseStatus('📡 Starting advertising...', 'scanning');

          const result = await BleAdvertiser.startAdvertising({
            serviceUuid: '0000180A-0000-1000-8000-00805F9B34FB', // Device Information Service
            manufacturerId: 0x004C, // Apple Company ID
            manufacturerData: '0102030405' // Custom data (hex)
          });

          isAdvertising = true;
          startBtn.style.display = 'none';
          stopBtn.style.display = 'inline-block';
          
          updateAdvertiseStatus('✅ Broadcasting! Other devices can now detect your phone.', 'connected');
          console.log('Advertising started:', result);

        } catch (error) {
          console.error('Advertising failed:', error);
          updateAdvertiseStatus(`❌ Failed: ${error}`, 'error');
        }
      });

      // Advertising 중지 버튼
      self.shadowRoot.querySelector('#stop-advertising').addEventListener('click', async function() {
        const startBtn = self.shadowRoot.querySelector('#start-advertising');
        const stopBtn = self.shadowRoot.querySelector('#stop-advertising');

        try {
          if (!BleAdvertiser || typeof BleAdvertiser.stopAdvertising !== 'function') {
            updateAdvertiseStatus('❌ Native plugin not available to stop.', 'error');
            console.error('BleAdvertiser plugin not available on this platform/runtime');
            return;
          }
          const result = await BleAdvertiser.stopAdvertising();
          
          isAdvertising = false;
          startBtn.style.display = 'inline-block';
          stopBtn.style.display = 'none';
          
          updateAdvertiseStatus('⏹️ Broadcasting stopped', '');
          console.log('Advertising stopped:', result);

        } catch (error) {
          console.error('Stop failed:', error);
          updateAdvertiseStatus(`❌ Failed to stop: ${error}`, 'error');
        }
      });
    }
  },
);

// titlebar는 그대로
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