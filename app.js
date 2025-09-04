// Servo Motor Sizing Application JavaScript

// Global variables
let currentStep = 1;
let isImperial = false;
let dutyCycleChart = null;
let torqueSpeedChart = null;

// Motor database from provided data (pricing removed)
const motorDatabase = [
    {
        type: "AC Servo - Small",
        powerKW: 0.4,
        powerHP: 0.54,
        peakTorqueNm: 1.9,
        contTorqueNm: 1.3,
        maxSpeedRPM: 3000,
        rotorInertia: 0.00018,
        efficiency: 92,
        applications: ["Precision positioning", "Light automation", "Small CNC axes"]
    },
    {
        type: "AC Servo - Medium",
        powerKW: 1.0,
        powerHP: 1.34,
        peakTorqueNm: 4.8,
        contTorqueNm: 3.2,
        maxSpeedRPM: 3000,
        rotorInertia: 0.00045,
        efficiency: 94,
        applications: ["CNC machines", "Robotics", "Packaging", "Assembly automation"]
    },
    {
        type: "AC Servo - Large",
        powerKW: 2.0,
        powerHP: 2.68,
        peakTorqueNm: 9.5,
        contTorqueNm: 6.4,
        maxSpeedRPM: 3000,
        rotorInertia: 0.0009,
        efficiency: 95,
        applications: ["Heavy automation", "Machine tools", "Material handling"]
    },
    {
        type: "BLDC - High Speed",
        powerKW: 0.75,
        powerHP: 1.01,
        peakTorqueNm: 2.4,
        contTorqueNm: 1.6,
        maxSpeedRPM: 8000,
        rotorInertia: 0.00025,
        efficiency: 90,
        applications: ["High-speed applications", "Spindles", "Centrifuges"]
    },
    {
        type: "Direct Drive Servo",
        powerKW: 1.5,
        powerHP: 2.01,
        peakTorqueNm: 25,
        contTorqueNm: 15,
        maxSpeedRPM: 300,
        rotorInertia: 0.008,
        efficiency: 96,
        applications: ["Robotics", "Direct drive systems", "High precision positioning"]
    },
    {
        type: "Linear Servo Motor",
        powerKW: 0.8,
        powerHP: 1.07,
        peakTorqueNm: 120,
        contTorqueNm: 80,
        maxSpeedRPM: 2000,
        rotorInertia: 0.0003,
        efficiency: 93,
        applications: ["Linear positioning", "High-speed pick and place", "Semiconductor equipment"]
    }
];

// Friction coefficients
const frictionCoefficients = {
    "Steel on Steel (lubricated)": 0.15,
    "Linear bearings": 0.002,
    "Ball screws": 0.05,
    "Gear systems": 0.1,
    "Belts and pulleys": 0.03,
    "Custom": 0.1
};

// Initialize application
document.addEventListener('DOMContentLoaded', function() {
    console.log('Application initializing...');
    initializeEventListeners();
    updateUnits();
    updateCalculations();
    setTimeout(initializeCharts, 100);
    updateApplicationTypeSettings();
    updateStepDisplay();
    updateNavigationButtons();
});

// Event Listeners
function initializeEventListeners() {
    console.log('Setting up event listeners...');
    
    // Units toggle
    const unitsToggle = document.getElementById('unitsToggle');
    if (unitsToggle) {
        unitsToggle.addEventListener('change', toggleUnits);
    }
    
    // Form inputs with proper event delegation
    const inputs = [
        'applicationType', 'maxSpeed', 'accelTime', 'decelTime', 'dwellTime', 
        'loadMass', 'externalForces', 'gearRatio', 'gravityAngle'
    ];
    
    inputs.forEach(id => {
        const element = document.getElementById(id);
        if (element) {
            element.addEventListener('input', function() {
                updateCalculations();
            });
            element.addEventListener('change', function() {
                updateCalculations();
            });
        }
    });
    
    // Special handlers
    const applicationType = document.getElementById('applicationType');
    if (applicationType) {
        applicationType.addEventListener('change', function() {
            updateApplicationTypeSettings();
        });
    }
    
    const sCurve = document.getElementById('sCurve');
    if (sCurve) {
        sCurve.addEventListener('input', function() {
            updateSCurveValue();
        });
    }
    
    const frictionCoeff = document.getElementById('frictionCoeff');
    if (frictionCoeff) {
        frictionCoeff.addEventListener('input', function() {
            updateFrictionValue();
        });
    }
    
    const frictionPreset = document.getElementById('frictionPreset');
    if (frictionPreset) {
        frictionPreset.addEventListener('change', function() {
            updateFrictionPreset();
        });
    }
    
    const gravityCompensation = document.getElementById('gravityCompensation');
    if (gravityCompensation) {
        gravityCompensation.addEventListener('change', function() {
            toggleGravityAngle();
        });
    }
    
    const safetyFactor = document.getElementById('safetyFactor');
    if (safetyFactor) {
        safetyFactor.addEventListener('input', function() {
            updateSafetyFactorValue();
        });
    }
    
    // Step navigation - fixed event handling
    document.querySelectorAll('.step').forEach(step => {
        step.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            const stepNumber = parseInt(this.dataset.step);
            console.log('Step clicked:', stepNumber);
            goToStep(stepNumber);
        });
    });
}

// Global functions for navigation
function nextStep() {
    console.log('Next step called, current:', currentStep);
    if (currentStep < 6) {
        currentStep++;
        updateStepDisplay();
        updateNavigationButtons();
    }
}

function previousStep() {
    console.log('Previous step called, current:', currentStep);
    if (currentStep > 1) {
        currentStep--;
        updateStepDisplay();
        updateNavigationButtons();
    }
}

function goToStep(stepNumber) {
    console.log('Going to step:', stepNumber);
    if (stepNumber >= 1 && stepNumber <= 6) {
        currentStep = stepNumber;
        updateStepDisplay();
        updateNavigationButtons();
    }
}

function exportResults() {
    console.log('Export results clicked');
    const calculations = performCalculations();
    
    // Create a simple text report
    let report = `Servo Motor Sizing Report\n`;
    report += `=======================\n\n`;
    
    report += `Application Setup:\n`;
    report += `- Type: ${document.getElementById('applicationType')?.value || 'N/A'}\n`;
    report += `- Accuracy: ${document.getElementById('accuracy')?.value || 'N/A'} ${document.getElementById('accuracyUnit')?.textContent || ''}\n`;
    report += `- Temperature: ${document.getElementById('tempRange')?.value || 'N/A'}°C\n`;
    report += `- IP Rating: ${document.getElementById('ipRating')?.value || 'N/A'}\n\n`;
    
    report += `Motion Profile:\n`;
    report += `- Motion Type: ${document.getElementById('motionType')?.value || 'N/A'}\n`;
    report += `- Max Speed: ${document.getElementById('maxSpeed')?.value || 'N/A'} ${document.getElementById('speedUnit')?.textContent || ''}\n`;
    report += `- Acceleration Time: ${document.getElementById('accelTime')?.value || 'N/A'}s\n`;
    report += `- Deceleration Time: ${document.getElementById('decelTime')?.value || 'N/A'}s\n`;
    report += `- Dwell Time: ${document.getElementById('dwellTime')?.value || 'N/A'}s\n\n`;
    
    report += `Calculated Requirements:\n`;
    report += `- Peak Torque: ${calculations.peakTorque.toFixed(2)} Nm\n`;
    report += `- RMS Torque: ${calculations.rmsTorque.toFixed(2)} Nm\n`;
    report += `- Required Power: ${calculations.power.toFixed(3)} kW\n`;
    report += `- Load Inertia: ${calculations.reflectedInertia.toFixed(6)} kg·m²\n\n`;
    
    report += `Top Motor Recommendation:\n`;
    report += `- Type: ${motorDatabase[0].type}\n`;
    report += `- Power: ${motorDatabase[0].powerKW} kW\n`;
    report += `- Peak Torque: ${motorDatabase[0].peakTorqueNm} Nm\n`;
    report += `- Applications: ${motorDatabase[0].applications.join(', ')}\n`;
    
    // Download as text file
    const blob = new Blob([report], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'servo_motor_sizing_report.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// Units conversion
function toggleUnits() {
    isImperial = document.getElementById('unitsToggle').checked;
    updateUnits();
    updateCalculations();
}

function updateUnits() {
    const speedUnit = document.getElementById('speedUnit');
    const accuracyUnit = document.getElementById('accuracyUnit');
    const forceUnit = document.getElementById('forceUnit');
    
    if (speedUnit && accuracyUnit && forceUnit) {
        if (isImperial) {
            speedUnit.textContent = 'ft/min';
            accuracyUnit.textContent = 'in';
            forceUnit.textContent = 'lbf';
        } else {
            speedUnit.textContent = 'RPM';
            accuracyUnit.textContent = 'mm';
            forceUnit.textContent = 'N';
        }
    }
}

function updateStepDisplay() {
    console.log('Updating step display to:', currentStep);
    
    // Update progress indicator
    document.querySelectorAll('.step').forEach((step, index) => {
        step.classList.remove('active');
        if (parseInt(step.dataset.step) === currentStep) {
            step.classList.add('active');
        }
    });
    
    // Update tab content
    document.querySelectorAll('.tab-content').forEach((tab, index) => {
        tab.classList.remove('active');
        if (parseInt(tab.dataset.tab) === currentStep) {
            tab.classList.add('active');
        }
    });
    
    // Update calculations and recommendations when stepping through
    if (currentStep >= 4) {
        updateCalculations();
    }
    if (currentStep >= 5) {
        updateMotorRecommendations();
    }
    if (currentStep >= 6) {
        updatePerformanceVerification();
    }
}

function updateNavigationButtons() {
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    const exportBtn = document.getElementById('exportBtn');
    
    if (prevBtn) {
        prevBtn.disabled = currentStep === 1;
    }
    
    if (nextBtn && exportBtn) {
        if (currentStep === 6) {
            nextBtn.style.display = 'none';
            exportBtn.style.display = 'inline-flex';
        } else {
            nextBtn.style.display = 'inline-flex';
            exportBtn.style.display = 'none';
        }
    }
}

// Application type settings
function updateApplicationTypeSettings() {
    const applicationType = document.getElementById('applicationType');
    const gravitySection = document.getElementById('gravitySection');
    const speedUnit = document.getElementById('speedUnit');
    const accuracyUnit = document.getElementById('accuracyUnit');
    
    if (applicationType && gravitySection && speedUnit && accuracyUnit) {
        const appType = applicationType.value;
        
        if (appType === 'Linear Vertical') {
            gravitySection.style.display = 'block';
        } else {
            gravitySection.style.display = 'none';
        }
        
        // Update units based on application type
        if (appType.includes('Linear')) {
            if (!isImperial) {
                speedUnit.textContent = 'mm/s';
                accuracyUnit.textContent = 'mm';
            } else {
                speedUnit.textContent = 'in/s';
                accuracyUnit.textContent = 'in';
            }
        } else {
            speedUnit.textContent = 'RPM';
            accuracyUnit.textContent = '°';
        }
    }
    
    updateCalculations();
}

// Slider updates
function updateSCurveValue() {
    const slider = document.getElementById('sCurve');
    if (slider) {
        const valueSpan = slider.nextElementSibling;
        if (valueSpan) {
            valueSpan.textContent = slider.value + '%';
        }
        updateDutyCycleChart();
    }
}

function updateFrictionValue() {
    const slider = document.getElementById('frictionCoeff');
    if (slider) {
        const valueSpan = slider.nextElementSibling;
        if (valueSpan) {
            const value = parseFloat(slider.value) / 1000;
            valueSpan.textContent = value.toFixed(3);
        }
        updateCalculations();
    }
}

function updateFrictionPreset() {
    const preset = document.getElementById('frictionPreset');
    const slider = document.getElementById('frictionCoeff');
    
    if (preset && slider && preset.value !== 'custom') {
        const value = parseFloat(preset.value);
        slider.value = value * 1000;
        updateFrictionValue();
    }
}

function updateSafetyFactorValue() {
    const slider = document.getElementById('safetyFactor');
    if (slider) {
        const valueSpan = slider.nextElementSibling;
        if (valueSpan) {
            const value = parseFloat(slider.value) / 100;
            valueSpan.textContent = value.toFixed(1);
        }
        updateCalculations();
    }
}

function toggleGravityAngle() {
    const checkbox = document.getElementById('gravityCompensation');
    const angleGroup = document.getElementById('gravityAngleGroup');
    
    if (checkbox && angleGroup) {
        if (checkbox.checked) {
            angleGroup.style.display = 'block';
        } else {
            angleGroup.style.display = 'none';
        }
        updateCalculations();
    }
}

// Calculations
function updateCalculations() {
    try {
        const calculations = performCalculations();
        updateCalculationDisplay(calculations);
    } catch (error) {
        console.error('Error in calculations:', error);
    }
}

function performCalculations() {
    // Get input values with fallbacks
    const maxSpeed = parseFloat(document.getElementById('maxSpeed')?.value) || 1000;
    const accelTime = parseFloat(document.getElementById('accelTime')?.value) || 0.5;
    const decelTime = parseFloat(document.getElementById('decelTime')?.value) || 0.5;
    const dwellTime = parseFloat(document.getElementById('dwellTime')?.value) || 1;
    const loadMass = parseFloat(document.getElementById('loadMass')?.value) || 10;
    const frictionCoeff = parseFloat(document.getElementById('frictionCoeff')?.value) / 1000 || 0.1;
    const externalForces = parseFloat(document.getElementById('externalForces')?.value) || 0;
    const gearRatio = parseFloat(document.getElementById('gearRatio')?.value) || 1;
    const safetyFactor = parseFloat(document.getElementById('safetyFactor')?.value) / 100 || 1.5;
    const gravityCompensation = document.getElementById('gravityCompensation')?.checked || false;
    const gravityAngle = parseFloat(document.getElementById('gravityAngle')?.value) || 90;
    
    // Convert speed to rad/s
    const maxSpeedRadS = maxSpeed * (2 * Math.PI) / 60;
    
    // Calculate acceleration
    const acceleration = maxSpeedRadS / accelTime;
    
    // Load inertia calculation (simplified - assume rotary system)
    const loadInertia = loadMass * 0.001; // Simplified conversion
    
    // Reflected inertia
    const reflectedInertia = loadInertia / (gearRatio * gearRatio);
    
    // Torque calculations
    const frictionTorque = frictionCoeff * loadMass * 9.81 * 0.1; // Simplified
    const externalTorque = externalForces * 0.1; // Simplified conversion
    
    let gravityTorque = 0;
    if (gravityCompensation) {
        gravityTorque = loadMass * 9.81 * Math.sin(gravityAngle * Math.PI / 180) * 0.1;
    }
    
    const accelerationTorque = reflectedInertia * acceleration;
    const peakTorque = (accelerationTorque + frictionTorque + gravityTorque + externalTorque) * safetyFactor;
    
    // RMS Torque calculation
    const totalCycleTime = accelTime + dwellTime + decelTime;
    const accelTorqueSq = Math.pow(accelerationTorque + frictionTorque + gravityTorque, 2);
    const constTorqueSq = Math.pow(frictionTorque + gravityTorque, 2);
    const decelTorqueSq = Math.pow(-accelerationTorque + frictionTorque + gravityTorque, 2);
    
    const rmsTorque = Math.sqrt(
        (accelTorqueSq * accelTime + constTorqueSq * dwellTime + decelTorqueSq * decelTime) / totalCycleTime
    ) * safetyFactor;
    
    // Power calculation
    const averageSpeed = maxSpeedRadS * 0.7; // Simplified average
    const power = (rmsTorque * averageSpeed) / 1000; // kW
    
    // Motor inertia recommendations (1:1 to 10:1 ratio)
    const motorInertiaMin = reflectedInertia;
    const motorInertiaMax = reflectedInertia * 10;
    
    return {
        peakTorque,
        rmsTorque,
        power,
        reflectedInertia,
        motorInertiaMin,
        motorInertiaMax,
        acceleration
    };
}

function updateCalculationDisplay(calculations) {
    // Update torque values
    const elements = {
        peakTorqueNm: calculations.peakTorque.toFixed(2),
        peakTorqueLbIn: (calculations.peakTorque * 8.85).toFixed(2),
        rmsTorqueNm: calculations.rmsTorque.toFixed(2),
        rmsTorqueLbIn: (calculations.rmsTorque * 8.85).toFixed(2),
        powerKW: calculations.power.toFixed(3),
        powerHP: (calculations.power * 1.34).toFixed(3),
        reflectedInertia: calculations.reflectedInertia.toFixed(6),
        motorInertiaMin: calculations.motorInertiaMin.toFixed(6),
        motorInertiaMax: calculations.motorInertiaMax.toFixed(6),
        acceleration: calculations.acceleration.toFixed(2)
    };
    
    Object.entries(elements).forEach(([id, value]) => {
        const element = document.getElementById(id);
        if (element) {
            element.textContent = value;
        }
    });
}

// Motor recommendations
function updateMotorRecommendations() {
    const calculations = performCalculations();
    const tableBody = document.getElementById('recommendationsTable');
    
    if (!tableBody) return;
    
    // Calculate suitability scores for each motor
    const recommendations = motorDatabase.map(motor => {
        let suitabilityScore = 10;
        
        // Check torque requirements
        if (motor.peakTorqueNm < calculations.peakTorque) suitabilityScore -= 4;
        if (motor.contTorqueNm < calculations.rmsTorque) suitabilityScore -= 3;
        
        // Check power requirements
        if (motor.powerKW < calculations.power) suitabilityScore -= 2;
        
        // Check inertia matching
        const inertiaRatio = motor.rotorInertia / calculations.reflectedInertia;
        if (inertiaRatio < 1 || inertiaRatio > 10) suitabilityScore -= 1;
        
        suitabilityScore = Math.max(1, suitabilityScore);
        
        return {
            ...motor,
            suitabilityScore
        };
    }).sort((a, b) => b.suitabilityScore - a.suitabilityScore);
    
    // Generate table HTML
    tableBody.innerHTML = recommendations.map(motor => {
        const suitabilityClass = motor.suitabilityScore >= 8 ? 'excellent' : 
                               motor.suitabilityScore >= 6 ? 'good' : 'poor';
        
        return `
            <tr>
                <td>${motor.type}</td>
                <td>${motor.powerKW} kW (${motor.powerHP} HP)</td>
                <td>${motor.peakTorqueNm} Nm (${(motor.peakTorqueNm * 8.85).toFixed(1)} lb-in)</td>
                <td>${motor.contTorqueNm} Nm (${(motor.contTorqueNm * 8.85).toFixed(1)} lb-in)</td>
                <td>${motor.maxSpeedRPM} RPM</td>
                <td>${motor.rotorInertia.toFixed(6)} kg·m²</td>
                <td>${motor.efficiency}%</td>
                <td><div class="application-list">${motor.applications.join(', ')}</div></td>
                <td><span class="suitability-score suitability-${suitabilityClass}">${motor.suitabilityScore}</span></td>
            </tr>
        `;
    }).join('');
}

// Performance verification
function updatePerformanceVerification() {
    const calculations = performCalculations();
    
    // Update inertia ratio
    const bestMotor = motorDatabase[0]; // Simplified - use first motor
    const inertiaRatio = bestMotor.rotorInertia / calculations.reflectedInertia;
    
    const inertiaRatioElement = document.getElementById('inertiaRatio');
    if (inertiaRatioElement) {
        inertiaRatioElement.textContent = `1:${inertiaRatio.toFixed(1)}`;
    }
    
    const ratioStatus = document.getElementById('ratioStatus');
    if (ratioStatus) {
        if (inertiaRatio >= 1 && inertiaRatio <= 3) {
            ratioStatus.textContent = 'Optimal';
            ratioStatus.className = 'ratio-status optimal';
        } else if (inertiaRatio <= 10) {
            ratioStatus.textContent = 'Acceptable';
            ratioStatus.className = 'ratio-status acceptable';
        } else {
            ratioStatus.textContent = 'Poor';
            ratioStatus.className = 'ratio-status poor';
        }
    }
    
    // Update other metrics
    const metricsUpdates = {
        tempRise: '35°C',
        energyPerCycle: (calculations.power * 0.1).toFixed(3) + ' kWh',
        motorUtilization: '75%'
    };
    
    Object.entries(metricsUpdates).forEach(([id, value]) => {
        const element = document.getElementById(id);
        if (element) {
            element.textContent = value;
        }
    });
    
    updateTorqueSpeedChart();
}

// Charts
function initializeCharts() {
    console.log('Initializing charts...');
    try {
        initializeDutyCycleChart();
        initializeTorqueSpeedChart();
    } catch (error) {
        console.error('Error initializing charts:', error);
    }
}

function initializeDutyCycleChart() {
    const ctx = document.getElementById('dutyCycleChart');
    if (!ctx) {
        console.error('Duty cycle chart canvas not found');
        return;
    }
    
    dutyCycleChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'Velocity',
                data: [],
                borderColor: '#1FB8CD',
                backgroundColor: 'rgba(31, 184, 205, 0.1)',
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true
                }
            },
            scales: {
                x: {
                    title: {
                        display: true,
                        text: 'Time (s)'
                    }
                },
                y: {
                    title: {
                        display: true,
                        text: 'Velocity (RPM)'
                    }
                }
            }
        }
    });
    
    updateDutyCycleChart();
}

function updateDutyCycleChart() {
    if (!dutyCycleChart) return;
    
    const accelTime = parseFloat(document.getElementById('accelTime')?.value) || 0.5;
    const decelTime = parseFloat(document.getElementById('decelTime')?.value) || 0.5;
    const dwellTime = parseFloat(document.getElementById('dwellTime')?.value) || 1;
    const maxSpeed = parseFloat(document.getElementById('maxSpeed')?.value) || 1000;
    const sCurvePercent = parseFloat(document.getElementById('sCurve')?.value) || 50;
    
    const totalTime = accelTime + dwellTime + decelTime;
    const timeStep = totalTime / 100;
    
    const labels = [];
    const data = [];
    
    for (let i = 0; i <= 100; i++) {
        const t = i * timeStep;
        labels.push(t.toFixed(2));
        
        let velocity = 0;
        
        if (t <= accelTime) {
            // Acceleration phase with S-curve
            const progress = t / accelTime;
            const sFactor = sCurvePercent / 100;
            if (sFactor > 0) {
                velocity = maxSpeed * (1 - Math.cos(Math.PI * progress * sFactor)) / 2 / sFactor;
            } else {
                velocity = maxSpeed * progress;
            }
        } else if (t <= accelTime + dwellTime) {
            // Constant velocity phase
            velocity = maxSpeed;
        } else {
            // Deceleration phase
            const decelProgress = (t - accelTime - dwellTime) / decelTime;
            velocity = maxSpeed * (1 - decelProgress);
        }
        
        data.push(Math.max(0, velocity));
    }
    
    dutyCycleChart.data.labels = labels;
    dutyCycleChart.data.datasets[0].data = data;
    dutyCycleChart.update();
}

function initializeTorqueSpeedChart() {
    const ctx = document.getElementById('torqueSpeedChart');
    if (!ctx) {
        console.error('Torque speed chart canvas not found');
        return;
    }
    
    torqueSpeedChart = new Chart(ctx, {
        type: 'line',
        data: {
            datasets: [{
                label: 'Motor Torque Curve',
                data: [],
                borderColor: '#FFC185',
                backgroundColor: 'rgba(255, 193, 133, 0.1)',
                tension: 0.1
            }, {
                label: 'Operating Point',
                data: [],
                borderColor: '#B4413C',
                backgroundColor: '#B4413C',
                pointRadius: 8,
                showLine: false
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true
                }
            },
            scales: {
                x: {
                    type: 'linear',
                    title: {
                        display: true,
                        text: 'Speed (RPM)'
                    }
                },
                y: {
                    title: {
                        display: true,
                        text: 'Torque (Nm)'
                    }
                }
            }
        }
    });
    
    updateTorqueSpeedChart();
}

function updateTorqueSpeedChart() {
    if (!torqueSpeedChart) return;
    
    const calculations = performCalculations();
    const maxSpeed = parseFloat(document.getElementById('maxSpeed')?.value) || 1000;
    
    // Generate motor torque curve (typical servo motor curve)
    const motorCurve = [];
    const bestMotor = motorDatabase[0]; // Simplified
    
    for (let speed = 0; speed <= bestMotor.maxSpeedRPM; speed += bestMotor.maxSpeedRPM / 20) {
        let torque;
        if (speed <= bestMotor.maxSpeedRPM * 0.3) {
            torque = bestMotor.peakTorqueNm;
        } else {
            torque = bestMotor.contTorqueNm * bestMotor.maxSpeedRPM * 0.3 / speed;
        }
        motorCurve.push({ x: speed, y: Math.max(0, torque) });
    }
    
    // Operating point
    const operatingPoint = [{ x: maxSpeed, y: calculations.rmsTorque }];
    
    torqueSpeedChart.data.datasets[0].data = motorCurve;
    torqueSpeedChart.data.datasets[1].data = operatingPoint;
    torqueSpeedChart.update();
}