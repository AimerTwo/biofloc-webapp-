import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";
import { getDatabase, ref, onValue, set, remove, update, query, orderByKey, limitToLast, onChildAdded, endAt, get } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-database.js";
import { getStorage, ref as storageRef, getDownloadURL } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-storage.js";
import { createTemperatureChart, createPhChart, createTdsChart } from "./charts-definition.js";
import { createTemperatureGauge, createPhGauge, createTdsGauge } from "./gauges-definition.js";

// Debug flag - set to false to reduce console logging
const DEBUG = false;

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBm1AEqQp3hqLo9ok3dqBs63u4FciItBDs",
  authDomain: "biofloc-monitor-c6a97.firebaseapp.com",
  databaseURL: "https://biofloc-monitor-c6a97-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "biofloc-monitor-c6a97",
  storageBucket: "biofloc-monitor-c6a97.firebasestorage.app",
    messagingSenderId: "470026330715",
    appId: "1:470026330715:web:7b3ca16192b23fb811d57e"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const database = getDatabase(app);
const storage = getStorage(app);

// Listener Management - Prevent duplicate listeners
const listenerState = {
  sensorListener: null,
  chartListener: null,
  gpioListener: null,
  volumeListener: null,
  cameraListener: null,
  tableListener: null
};

const epochToJsDate = (epochTime) => new Date(epochTime * 1000);

const epochToDateTime = (epochTime) => {
  if (!epochTime) return 'N/A';
  const date = epochToJsDate(epochTime);
  return `${date.getFullYear()}/${String(date.getMonth() + 1).padStart(2, '0')}/${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}:${String(date.getSeconds()).padStart(2, '0')}`;
};

// Validate sensor reading - ensure it's a valid number
const validateReading = (value) => typeof value === 'number' && !isNaN(value);

// Validate and format sensor reading
const formatReading = (value) => (validateReading(value) ? value.toFixed(2) : 'N/A');

const plotValues = (chart, timestamp, value) => {
  if (!validateReading(value) || !timestamp) return;
  const x = epochToJsDate(timestamp).getTime();
  const y = Number(value);
  const shift = chart.series[0].data.length > 40;
  chart.series[0].addPoint([x, y], true, shift, true);
};

// DOM elements
const loginContainer = document.querySelector('#login-container');
const loginElement = document.querySelector('#login-form');
const contentElement = document.querySelector('#content-sign-in');
const userDetailsElement = document.querySelector('#user-details');
const authBarElement = document.querySelector('#authentication-bar');
const deleteButtonElement = document.getElementById('delete-button');
const deleteModalElement = document.getElementById('delete-modal');
const deleteDataFormElement = document.querySelector('#delete-data-form');
const viewDataButtonElement = document.getElementById('view-data-button');
const hideDataButtonElement = document.getElementById('hide-data-button');
const tableContainerElement = document.querySelector('#table-container');
const chartsRangeInputElement = document.getElementById('charts-range');
const loadDataButtonElement = document.getElementById('load-data');
const cardsCheckboxElement = document.querySelector('input[name=cards-checkbox]');
const gaugesCheckboxElement = document.querySelector('input[name=gauges-checkbox]');
const chartsCheckboxElement = document.querySelector('input[name=charts-checkbox]');
const espcamCheckboxElement = document.querySelector('input[name=espcam-checkbox]');
const cardsReadingsElement = document.querySelector('#cards-div');
const gaugesReadingsElement = document.querySelector('#gauges-div');
const chartsDivElement = document.querySelector('#charts-div');
const espcamDivElement = document.querySelector('#espcam-div');
const tempElement = document.getElementById('temp');
const phElement = document.getElementById('ph');
const tdsElement = document.getElementById('tds');
// Removed humElement and presElement
const updateElement = document.getElementById('lastUpdate');

// Volume adjustment elements
const volumeForm = document.getElementById('volume-form');
const volumeInput = document.getElementById('volume-input');
const volumeStatus = document.getElementById('volume-status');

// GPIO elements
const btn1On = document.getElementById('btn1On');
const btn1Off = document.getElementById('btn1Off');
const btn2On = document.getElementById('btn2On');
const btn2Off = document.getElementById('btn2Off');
const btn3On = document.getElementById('btn3On');
const btn3Off = document.getElementById('btn3Off');
const state1 = document.getElementById('state1');
const state2 = document.getElementById('state2');
const state3 = document.getElementById('state3');

// ESPCam elements
const btnCapture = document.getElementById('btn-capture');
const captureStatusElement = document.getElementById('capture-status');
const cameraImageElement = document.getElementById('camera-image');

// Chart and Gauge variables
let chartT; // Temperature chart
let chartP; // pH chart
let chartTds; // TDS chart
let gaugeT; // Temperature gauge
let gaugeP; // pH gauge
let gaugeTds; // TDS gauge

// ============= CENTRALIZED BUTTON LISTENERS (OUTSIDE setupUI) =============

// Setup Checkbox and Display Control Listeners
const setupDisplayControls = () => {
  cardsCheckboxElement?.addEventListener('change', () => {
    cardsReadingsElement.style.display = cardsCheckboxElement.checked ? 'block' : 'none';
  });

  gaugesCheckboxElement?.addEventListener('change', () => {
    gaugesReadingsElement.style.display = gaugesCheckboxElement.checked ? 'block' : 'none';
  });

  chartsCheckboxElement?.addEventListener('change', () => {
    chartsDivElement.style.display = chartsCheckboxElement.checked ? 'block' : 'none';
  });

  espcamCheckboxElement?.addEventListener('change', () => {
    espcamDivElement.style.display = espcamCheckboxElement.checked ? 'block' : 'none';
  });
};

// Setup Table View Controls
const setupTableControls = () => {
  // viewDataButtonElement listener is added in setupUI after loadTableData is defined
  // Here we only set up the hide button which doesn't need to call loadTableData

  hideDataButtonElement?.addEventListener('click', () => {
    tableContainerElement.style.display = 'none';
    viewDataButtonElement.style.display = 'inline-block';
    hideDataButtonElement.style.display = 'none';
    loadDataButtonElement.style.display = 'none';
  });
};

// Setup GPIO Button Listeners - OUTSIDE setupUI, called once
const setupGPIOButtons = () => {
  btn1On?.addEventListener('click', () => {
    set(ref(database, 'board1/outputs/digital/2'), false);
  });

  btn1Off?.addEventListener('click', () => {
    set(ref(database, 'board1/outputs/digital/2'), true);
  });

  btn2On?.addEventListener('click', () => {
    set(ref(database, 'board1/outputs/digital/5'), true);
  });

  btn2Off?.addEventListener('click', () => {
    set(ref(database, 'board1/outputs/digital/5'), false);
  });

  btn3On?.addEventListener('click', () => {
    set(ref(database, 'board1/outputs/digital/14'), true);
  });

  btn3Off?.addEventListener('click', () => {
    set(ref(database, 'board1/outputs/digital/14'), false);
  });
};

// Setup ESPCam Button - OUTSIDE setupUI
const setupESPCamButton = () => {
  btnCapture?.addEventListener('click', () => {
    if (!btnCapture.disabled) {
      set(ref(database, 'Camera'), true);
    }
  });
};

// Setup Delete Button - OUTSIDE setupUI
const setupDeleteButton = () => {
  deleteButtonElement?.addEventListener('click', (e) => {
    e.preventDefault();
    deleteModalElement.style.display = 'block';
  });

  deleteDataFormElement?.addEventListener('submit', (e) => {
    e.preventDefault();
    const dbRef = ref(database, `UsersData/${auth.currentUser?.uid}/readings`);
    remove(dbRef);
    deleteModalElement.style.display = 'none';
    resetUIAfterDelete();
  });
};

// Helper to reset UI after data deletion
const resetUIAfterDelete = () => {
  tempElement.innerHTML = 'N/A';
  phElement.innerHTML = 'N/A';
  tdsElement.innerHTML = 'N/A';
  updateElement.innerHTML = 'N/A';
  if (gaugeT) gaugeT.value = 0;
  if (gaugeP) gaugeP.setValue(0);
  if (gaugeTds) gaugeTds.setValue(0);
};

// ============= END CENTRALIZED BUTTON LISTENERS =============

// Manage Login/Logout UI
const setupUI = (user) => {
  if (DEBUG) console.log('setupUI called with user:', user ? user.email : null);
  if (user) {
    // Toggle UI elements for logged-in state
    loginContainer.style.display = 'none';
    contentElement.style.display = 'block';
    authBarElement.style.display = 'flex';
    userDetailsElement.innerHTML = user.email;

    const uid = user.uid;
    const dbPath = `UsersData/${uid}/readings`;
    const chartPath = `UsersData/${uid}/charts/range`;

    // Database references
    const dbRef = ref(database, dbPath);
    const chartRef = ref(database, chartPath);

    // Initialize gauges once
    gaugeT = createTemperatureGauge();
    gaugeT.draw();
    gaugeP = createPhGauge();
    gaugeTds = createTdsGauge();

    // ============= UNIFIED SENSOR LISTENER (replaces multiple listeners) =============
    // Clean up old listener if exists
    if (listenerState.sensorListener) listenerState.sensorListener();

    // Use onValue to listen for the latest reading and update ALL UI elements in one listener
    listenerState.sensorListener = onValue(dbRef, (snapshot) => {
      // Get the last reading - this handles both cards and gauges updates
      const dbSnapshot = snapshot;
      let latestData = null;
      let latestTimestamp = 0;

      dbSnapshot.forEach((child) => {
        const childTimestamp = child.key;
        if (childTimestamp > latestTimestamp) {
          latestTimestamp = childTimestamp;
          latestData = child.val();
        }
      });

      if (latestData && typeof latestData === 'object') {
        const { temperature, ph, tds, timestamp } = latestData;

        // Update Cards
        tempElement.innerHTML = formatReading(temperature);
        phElement.innerHTML = formatReading(ph);
        tdsElement.innerHTML = formatReading(tds);
        updateElement.innerHTML = epochToDateTime(timestamp);

        // Update Gauges
        if (validateReading(temperature)) gaugeT.value = temperature;

        // Update pH gauge
        if (validateReading(ph) && gaugeP) {
          gaugeP.setValue(ph);
        }

        // Update TDS gauge
        if (validateReading(tds) && gaugeTds) {
          gaugeTds.setValue(tds);
        }

        if (DEBUG) {
          console.log('Sensor update:', { temperature, ph, tds });
        }
      }
    }, (error) => {
      if (DEBUG) console.error('Sensor listener error:', error);
    });
    // ============= END UNIFIED SENSOR LISTENER =============

    // ============= OPTIMIZED CHART INITIALIZATION =============
    // Initialize charts once on login, don't recreate unnecessarily
    let chartsInitialized = false;
    let currentChartRange = 100;

    // Clean up old chart listener if exists
    if (listenerState.chartListener) listenerState.chartListener();

    // Listen for chart range changes - only recreate charts when range changes
    listenerState.chartListener = onValue(chartRef, (snapshot) => {
      const rawValue = snapshot.val();
      const newChartRange = Number.isInteger(Number(rawValue)) && Number(rawValue) > 0 ? Number(rawValue) : 100;

      // Only recreate charts if range actually changed
      if (newChartRange !== currentChartRange || !chartsInitialized) {
        currentChartRange = newChartRange;

        // Destroy existing charts
        if (chartT) chartT.destroy();
        if (chartP) chartP.destroy();
        if (chartTds) chartTds.destroy();

        // Create new charts
        chartT = createTemperatureChart();
        chartP = createPhChart();
        chartTds = createTdsChart();

        chartsInitialized = true;

        // Load historical data with limit
        const readingsQuery = query(dbRef, orderByKey(), limitToLast(newChartRange));
        get(readingsQuery).then((querySnapshot) => {
          querySnapshot.forEach((child) => {
            const data = child.val();
            if (data && typeof data === 'object') {
              const { temperature, ph, tds, timestamp } = data;
              plotValues(chartT, timestamp, temperature);
              plotValues(chartP, timestamp, ph);
              plotValues(chartTds, timestamp, tds);
            }
          });
          if (DEBUG) console.log(`Charts initialized with ${newChartRange} data points`);
        });
      }
    }, (error) => {
      if (DEBUG) console.error('Chart range listener error:', error);
    });

    // Initialize chart range if it doesn't exist
    get(chartRef).then((snapshot) => {
      if (!snapshot.exists()) {
        set(chartRef, 100);
        if (DEBUG) console.log('Initialized charts/range to 100');
      }
    });

    // Update chart range on input change
    chartsRangeInputElement?.addEventListener('change', () => {
      const newValue = Number(chartsRangeInputElement.value);
      if (Number.isInteger(newValue) && newValue > 0) {
        set(chartRef, newValue);
      } else {
        console.warn('Invalid chart range input; must be a positive integer');
        chartsRangeInputElement.value = '';
      }
    });
    // ============= END OPTIMIZED CHART INITIALIZATION =============

    // ============= OPTIMIZED TABLE HANDLING (uses get() instead of onChildAdded) =============
    let lastTableTimestamp = 0;

    // Load table data using get() to prevent duplicate listeners
    const loadTableData = async () => {
      const tableQuery = query(dbRef, orderByKey(), limitToLast(100));
      try {
        const snapshot = await get(tableQuery);
        const dataList = [];
        snapshot.forEach((child) => {
          const data = child.val();
          if (data && typeof data === 'object') {
            dataList.push({ key: child.key, ...data });
          }
        });
        
        // Clear and repopulate table
        $('#tbody').empty();
        
        // Reverse to show newest at top, but oldest first in array for processing
        const reversedList = dataList.reverse();
        reversedList.forEach((element) => {
          if (validateReading(element.temperature) || validateReading(element.ph)) {
            const { temperature, ph, tds, timestamp } = element;
            const content = `
              <tr>
                <td>${epochToDateTime(timestamp)}</td>
                <td>${formatReading(temperature)}</td>
                <td>${formatReading(ph)}</td>
                <td>${formatReading(tds)}</td>
              </tr>`;
            $('#tbody').prepend(content);
          }
        });
        
        if (dataList.length > 0) {
          lastTableTimestamp = dataList[dataList.length - 1].key;
          if (DEBUG) console.log(`Table loaded with ${dataList.length} entries`);
        }
      } catch (error) {
        if (DEBUG) console.error('Error loading table:', error);
      }
    };

    // Append new data to table using get()
    const appendToTable = async () => {
      if (!lastTableTimestamp) {
        await loadTableData();
        return;
      }
      
      const tableQuery = query(dbRef, orderByKey(), limitToLast(100), endAt(String(lastTableTimestamp)));
      try {
        const snapshot = await get(tableQuery);
        const dataList = [];
        snapshot.forEach((child) => {
          const data = child.val();
          if (data && typeof data === 'object') {
            dataList.push({ key: child.key, ...data });
          }
        });
        
        if (dataList.length > 1) { // More than just the last timestamp
          lastTableTimestamp = dataList[0].key;
          const reversedList = dataList.reverse();
          // Skip first item (it's the one we already have) and process new ones
          reversedList.slice(1).forEach((element) => {
            if (validateReading(element.temperature) || validateReading(element.ph)) {
              const { temperature, ph, tds, timestamp } = element;
              const content = `
                <tr>
                  <td>${epochToDateTime(timestamp)}</td>
                  <td>${formatReading(temperature)}</td>
                  <td>${formatReading(ph)}</td>
                  <td>${formatReading(tds)}</td>
                </tr>`;
              $('#tbody').prepend(content);
            }
          });
          if (DEBUG) console.log(`Table appended with new entries`);
        }
      } catch (error) {
        if (DEBUG) console.error('Error appending to table:', error);
      }
    };

    // Setup load data button listener
    loadDataButtonElement?.addEventListener('click', appendToTable);
    // Override view data button to call loadTableData
    viewDataButtonElement?.removeEventListener('click', () => {});
    viewDataButtonElement?.addEventListener('click', async () => {
      tableContainerElement.style.display = 'block';
      viewDataButtonElement.style.display = 'none';
      hideDataButtonElement.style.display = 'inline-block';
      loadDataButtonElement.style.display = 'inline-block';
      await loadTableData();
    });
    // ============= END OPTIMIZED TABLE HANDLING =============

    // ============= GPIO CONTROL =============
    const gpioRef = ref(database, 'board1/outputs/digital');

    // Migrate old GPIO keys once
    const migrateOldGpioKeys = async () => {
      try {
        const snapshot = await get(gpioRef);
        const data = snapshot.val();
        if (!data) return;
        const updates = {};
        let need = false;
        if (data['12'] !== undefined && data['2'] === undefined) {
          updates['board1/outputs/digital/2'] = data['12'];
          updates['board1/outputs/digital/12'] = null;
          need = true;
        }
        if (data['13'] !== undefined && data['5'] === undefined) {
          updates['board1/outputs/digital/5'] = data['13'];
          updates['board1/outputs/digital/13'] = null;
          need = true;
        }
        if (need) {
          update(ref(database), updates)
            .then(() => {
              if (DEBUG) console.log('Migrated GPIO keys 12/13/14 -> 2/5/14');
            })
            .catch((err) => console.error('GPIO migration failed', err));
        }
      } catch (e) {
        console.error('Migration error', e);
      }
    };

    // Migrate and listen for GPIO state - only call once
    migrateOldGpioKeys();

    // Clean up old GPIO listener
    if (listenerState.gpioListener) listenerState.gpioListener();

    // Listen for GPIO state changes
    listenerState.gpioListener = onValue(gpioRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        // GPIO values are booleans, not numbers - check if value exists
        if (data['2'] !== null && data['2'] !== undefined) {
          state1.innerHTML = data['2'] ? 'OFF' : 'ON';
        }
        if (data['5'] !== null && data['5'] !== undefined) {
          state2.innerHTML = data['5'] ? 'ON' : 'OFF';
        }
        if (data['14'] !== null && data['14'] !== undefined) {
          state3.innerHTML = data['14'] ? 'ON' : 'OFF';
        }
      }
    });
    // ============= END GPIO CONTROL =============

    // ============= OPTIMIZED ESPCAM CONTROL =============
    const cameraRef = ref(database, 'Camera');
    let lastCameraImageTime = 0;

    // Load and display camera image with timestamp to bust cache
    const loadCameraImage = async () => {
      try {
        const imageRef = storageRef(storage, 'data/photo.jpg');
        const imageUrl = await getDownloadURL(imageRef);
        // Add timestamp to force browser to reload the image
        const timestamp = new Date().getTime();
        cameraImageElement.src = `${imageUrl}&t=${timestamp}`;
        lastCameraImageTime = timestamp;
        if (DEBUG) console.log('Camera image URL loaded with timestamp');
      } catch (error) {
        if (DEBUG) console.log('Camera image not available yet:', error.message);
      }
    };

    // Load image on initial load
    loadCameraImage();

    // Clean up old camera listener
    if (listenerState.cameraListener) listenerState.cameraListener();

    // Listen for camera state changes
    listenerState.cameraListener = onValue(cameraRef, (snapshot) => {
      const isUploading = snapshot.val() === true;

      if (isUploading) {
        btnCapture.disabled = true;
        btnCapture.style.opacity = '0.5';
        btnCapture.style.cursor = 'not-allowed';
        captureStatusElement.innerHTML = '<span style="color: orange;">Uploading...</span>';
      } else {
        btnCapture.disabled = false;
        btnCapture.style.opacity = '1';
        btnCapture.style.cursor = 'pointer';
        captureStatusElement.innerHTML = '<span style="color: green;">Ready</span>';
        // Load the new image after upload completes with slight delay
        setTimeout(loadCameraImage, 500);
      }
    });
    // ============= END OPTIMIZED ESPCAM CONTROL =============

    // ============= VOLUME ADJUSTMENT =============
    // Use board1 settings path so the device listening on /board1 receives instant updates
    const settingsRef = ref(database, `board1/settings/volume_m3`);

    // Load current volume
    get(settingsRef).then((snapshot) => {
      if (snapshot.exists()) {
        const currentVolume = snapshot.val();
        if (validateReading(currentVolume)) {
          volumeInput.value = currentVolume.toFixed(5);
        }
      }
    }).catch((error) => {
      if (DEBUG) console.error('Error loading volume:', error);
    });

    // Clean up old volume listener
    if (listenerState.volumeListener) listenerState.volumeListener();

    // Listen for volume changes from other devices
    listenerState.volumeListener = onValue(settingsRef, (snapshot) => {
      if (snapshot.exists()) {
        const currentVolume = snapshot.val();
        if (validateReading(currentVolume)) {
          volumeInput.value = currentVolume.toFixed(5);
          if (DEBUG) console.log('Volume updated from Firebase:', currentVolume);
        }
      }
    });

    // Handle volume form submission
    volumeForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const newVolume = parseFloat(volumeInput.value);

      // Validate input
      if (isNaN(newVolume) || newVolume <= 0 || newVolume > 1) {
        volumeStatus.innerHTML = '<span style="color: red;">Invalid volume. Must be between 0.00001 and 1 m³</span>';
        return;
      }

      // Save to Firebase
      set(settingsRef, newVolume).then(() => {
        volumeStatus.innerHTML = '<span style="color: green;">✓ Volume saved successfully!</span>';
        setTimeout(() => {
          volumeStatus.innerHTML = '';
        }, 3000);
        if (DEBUG) console.log('Volume saved to Firebase:', newVolume);
      }).catch((error) => {
        volumeStatus.innerHTML = '<span style="color: red;">Error saving volume: ' + error.message + '</span>';
        console.error('Error saving volume:', error);
      });
    });
    // ============= END VOLUME ADJUSTMENT =============


  } else {
    // Toggle UI elements for logged-out state
    if (DEBUG) console.log('Showing login form');
    loginContainer.style.display = 'flex';
    authBarElement.style.display = 'none';
    contentElement.style.display = 'none';

    // Clean up all listeners on logout
    Object.values(listenerState).forEach(listener => {
      if (typeof listener === 'function') listener();
    });

    // Destroy gauges and charts on logout
    if (gaugeT) gaugeT.destroy();
    if (gaugeP) gaugeP.stop();
    if (gaugeTds) gaugeTds.stop();
    if (chartT) chartT.destroy();
    if (chartP) chartP.destroy();
    if (chartTds) chartTds.destroy();

    gaugeT = null;
    gaugeP = null;
    gaugeTds = null;
    chartT = null;
    chartP = null;
    chartTds = null;
  }
};

// ============= INITIALIZE ALL BUTTON LISTENERS ON PAGE LOAD =============
// Call these ONCE when page loads, not every time setupUI is called
document.addEventListener('DOMContentLoaded', () => {
  setupDisplayControls();
  setupTableControls();
  setupGPIOButtons();
  setupESPCamButton();
  setupDeleteButton();
  if (DEBUG) console.log('All button listeners initialized');
});
// ============= END BUTTON LISTENER INITIALIZATION =============

// Expose setupUI to global scope for auth.js
window.setupUI = setupUI;
export { auth, setupUI };

