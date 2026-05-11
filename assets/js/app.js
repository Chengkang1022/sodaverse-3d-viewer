// Use global THREE (works with both ES modules via window.THREE and UMD)
if (typeof THREE === 'undefined' && typeof window.THREE !== 'undefined') {
    var THREE = window.THREE;
}

let scene, camera, renderer, currentModel, controls;
let currentModelIndex = 0;
let isRotating = true;
let isWireframe = false;
let isAnimating = false;
let isLightOn = true;
let isDragging = false;
let inertiaVelocity = { x: 0, y: 0, z: 0 };
const INERTIA_DAMPING = 0.95;
let light, light2, light3, light4;
let originalMaterials = new Map();
let mixer;
let wireframeMaterial;
const ANIMATION_DURATION = 500;

const defaultModels = [
    { path: 'models/cola_model_1.glb', name: 'Cola-FruttiPop' },
    { path: 'models/cola_model_2.glb', name: 'Cola-GrapeFusion' },
    { path: 'models/cola_model_3.glb', name: 'Cola-Blueberry' }
];

let models = [...defaultModels];
let isCustomModel = false;

function init() {
    wireframeMaterial = new THREE.MeshBasicMaterial({ color: 0xeeeeee, wireframe: true, transparent: true, opacity: 0.8 });
    
    scene = new THREE.Scene();
    scene.background = null; // new THREE.Color(0x0a0a1a);

    const wrapper = document.querySelector('.canvas-wrapper');
    const width = wrapper.clientWidth;
    const height = wrapper.clientHeight;

    camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
    camera.position.set(0, 0, 5);
    
    // Store original up vector
    var originalUp = new THREE.Vector3(0, 0, 1);
    camera.up.copy(originalUp);

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.5;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    document.getElementById('model-container').appendChild(renderer.domElement);

    setupLighting();
    setupControls();
    setupEventListeners();
    
    console.log('3D Viewer initialized successfully');
}

function setupLighting() {
    // Ambient light - soft base illumination
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    // Main key light - warm white
    light = new THREE.PointLight(0xffeedd, 3, 100);
    light.castShadow = true;
    scene.add(light);

    // Fill light - cool blue
    light2 = new THREE.PointLight(0x88aaff, 2, 100);
    scene.add(light2);

    // Rim light - pink accent
    light3 = new THREE.PointLight(0xffddff, 1.5, 80); // 0xff88aa
    scene.add(light3);

    // Top light - bright white
    light4 = new THREE.DirectionalLight(0xffffff, 2.5);
    scene.add(light4);
}

function setupControls() {
    // Custom mouse rotation - free 3D rotation with inertia
    const wrapper = document.getElementById('model-container');
    let lastX = 0, lastY = 0;
    let rotationSpeed = 0.005;
    
    // Inertia stored in global for animate() access
    inertiaVelocity = { x: 0, y: 0, z: 0 };
    const damping = INERTIA_DAMPING;
    
    // Prevent context menu
    wrapper.addEventListener('contextmenu', (e) => e.preventDefault());
    
    // Mouse down
    wrapper.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        isDragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
        inertiaVelocity.x = 0;
        inertiaVelocity.y = 0;
        inertiaVelocity.z = 0;
        wrapper.style.cursor = 'grabbing';
    });
    
    // Mouse move
    wrapper.addEventListener('mousemove', (e) => {
        if (!isDragging || !currentModel) return;
        
        const deltaX = e.clientX - lastX;
        const deltaY = e.clientY - lastY;
        
        // Store velocities for inertia
        inertiaVelocity.y = deltaX * rotationSpeed;
        inertiaVelocity.x = deltaY * rotationSpeed;
        inertiaVelocity.z = (deltaX + deltaY) * rotationSpeed * 0.3;
        
        // Apply rotation using quaternion
        const euler = new THREE.Euler(inertiaVelocity.x, inertiaVelocity.y, inertiaVelocity.z, 'XYZ');
        const quaternion = new THREE.Quaternion().setFromEuler(euler);
        currentModel.quaternion.premultiply(quaternion);
        
        lastX = e.clientX;
        lastY = e.clientY;
    });
    
    // Mouse up / leave
    const endDrag = () => {
        isDragging = false;
        wrapper.style.cursor = 'grab';
    };
    wrapper.addEventListener('mouseup', endDrag);
    wrapper.addEventListener('mouseleave', endDrag);
    
    // Touch support
    wrapper.addEventListener('touchstart', (e) => {
        if (e.touches.length === 1) {
            isDragging = true;
            lastX = e.touches[0].clientX;
            lastY = e.touches[0].clientY;
            inertiaVelocity.x = 0;
            inertiaVelocity.y = 0;
            inertiaVelocity.z = 0;
        }
    });
    
    wrapper.addEventListener('touchmove', (e) => {
        if (!isDragging || !currentModel || e.touches.length !== 1) return;
        
        const deltaX = e.touches[0].clientX - lastX;
        const deltaY = e.touches[0].clientY - lastY;
        
        inertiaVelocity.y = deltaX * rotationSpeed;
        inertiaVelocity.x = deltaY * rotationSpeed;
        inertiaVelocity.z = (deltaX + deltaY) * rotationSpeed * 0.3;
        
        const euler = new THREE.Euler(inertiaVelocity.x, inertiaVelocity.y, inertiaVelocity.z, 'XYZ');
        const quaternion = new THREE.Quaternion().setFromEuler(euler);
        currentModel.quaternion.premultiply(quaternion);
        
        lastX = e.touches[0].clientX;
        lastY = e.touches[0].clientY;
    });
    
    wrapper.addEventListener('touchend', () => {
        isDragging = false;
    });
    
    // Scroll to zoom
    wrapper.addEventListener('wheel', (e) => {
        e.preventDefault();
        const zoomSpeed = 0.001;
        const delta = e.deltaY * zoomSpeed;
        camera.position.z = Math.max(2, Math.min(15, camera.position.z + delta * 10));
    });
    
    wrapper.style.cursor = 'grab';
    
    console.log('Custom controls with inertia initialized');
}

function updateRotationButton() {
    const btn = document.querySelector('.control-btn[data-control="rotation"]');
    if (btn) {
        btn.classList.toggle('active', isRotating);
        const icon = btn.querySelector('i');
        if (icon) {
            icon.className = isRotating ? 'fas fa-sync' : 'fas fa-pause';
        }
    }
}

function setupEventListeners() {
    window.addEventListener('resize', onWindowResize);
    
    document.querySelector('.prev-btn').addEventListener('click', () => navigateModel(-1));
    document.querySelector('.next-btn').addEventListener('click', () => navigateModel(1));
    
    document.querySelectorAll('.model-btn[data-model]').forEach(btn => {
        btn.addEventListener('click', () => {
            const index = parseInt(btn.dataset.model);
            let direction = 'next'; // default
            
            if (currentModel && currentModelIndex >= 0 && currentModelIndex !== index) {
                // Calculate direction based on index difference
                const diff = index - currentModelIndex;
                // Simple logic: if target index is greater, go next; otherwise go prev
                direction = diff > 0 ? 'next' : 'prev';
                
                // Handle circular case: 0 -> 2 should be prev, 2 -> 0 should be next
                if (Math.abs(diff) > 1) {
                    direction = diff > 0 ? 'prev' : 'next';
                }
            }
            
            loadModel(index, direction);
            updateModelButtons(index);
        });
    });

    document.getElementById('uploadTrigger').addEventListener('click', () => {
        document.getElementById('glbUpload').click();
    });

    document.getElementById('glbUpload').addEventListener('change', handleFileUpload);
    
    document.querySelectorAll('.control-btn[data-control]').forEach(btn => {
        btn.addEventListener('click', () => handleControl(btn.dataset.control, btn));
    });
}

function handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        const arrayBuffer = e.target.result;
        const GLTFLoaderClass = THREE.GLTFLoader || window.GLTFLoader;
        if (!GLTFLoaderClass) {
            alert('GLTFLoader not available');
            return;
        }
        const loader = new GLTFLoaderClass();
        
        showLoading(true);
        
        loader.parse(arrayBuffer, '', (gltf) => {
            if (currentModel) scene.remove(currentModel);
            
            currentModel = gltf.scene;
            prepareModel(currentModel);
            
            // Apply wireframe mode if enabled
            if (isWireframe) {
                currentModel.traverse((child) => {
                    if (child.isMesh) {
                        originalMaterials.set(child, child.material);
                        child.material = wireframeMaterial;
                    }
                });
            }
            
            currentModel.position.y = 0;
            
            scene.add(currentModel);
            
            isCustomModel = true;
            currentModelIndex = -1;
            
            document.getElementById('modelName').textContent = file.name.replace('.glb', '');
            updateModelButtons(-1);
            showLoading(false);
            
            // Clear file input to allow re-uploading same file
            document.getElementById('glbUpload').value = '';
            
            if (gltf.animations && gltf.animations.length > 0) {
                mixer = new THREE.AnimationMixer(currentModel);
                mixer.clipAction(gltf.animations[0]).play();
                if (isAnimating) {
                    mixer.timeScale = 1;
                } else {
                    mixer.timeScale = 0;
                }
            }
        }, (error) => {
            console.error('Error loading GLB:', error);
            showLoading(false);
            alert('Error loading model. Please try a valid .glb file.');
        });
    };
    reader.readAsArrayBuffer(file);
}

function loadModel(index, direction = 'none') {
    // Allow loading if no model is currently loaded
    if (!currentModel) {
        // First load - allow any index
    } else if (index === currentModelIndex && !isCustomModel) {
        return; // Same model, skip
    }
    if (isAnimating && currentModel) return; // Don't interrupt if already animating
    
    const targetModel = models[index];
    
    console.log('loadModel:', index, direction);
    
    const GLTFLoaderClass = THREE.GLTFLoader || window.GLTFLoader;
    if (!GLTFLoaderClass) {
        console.error('GLTFLoader not available');
        return;
    }
    
    // Always show loading for model changes
    showLoading(true);
    isAnimating = true;
    
    new GLTFLoaderClass().load(
        targetModel.path,
        (gltf) => {
            console.log('Model loaded, starting transition');
            // Always do transition animation for smooth effect
            animateTransition(gltf.scene, direction, index, targetModel);
        },
        undefined,
        (err) => {
            console.error('Error loading model:', err);
            showLoading(false);
            isAnimating = false;
        }
    );
}

function animateTransition(newModel, direction, index, targetModel) {
    // direction: 'next' = from right, 'prev' = from left
    const fromRight = direction === 'next';
    const startX = fromRight ? 8 : -8;
    const endX = fromRight ? -8 : 8;
    
    console.log('animateTransition:', direction, 'fromRight:', fromRight);
    
    prepareModel(newModel);
    
    // Re-apply wireframe mode if enabled
    if (isWireframe) {
        newModel.traverse((child) => {
            if (child.isMesh) {
                // Save original material first, then apply wireframe
                originalMaterials.set(child, child.material);
                child.material = wireframeMaterial;
            }
        });
    }
    
    scene.add(newModel);
    
    const oldModel = currentModel;
    
    // Copy rotation from old model to new model for seamless transition
    if (oldModel) {
        newModel.rotation.copy(oldModel.rotation);
        newModel.quaternion.copy(oldModel.quaternion);
    }
    
    if (oldModel) {
        oldModel.position.set(0, 0, 0);
    }
    newModel.position.set(startX, 0, 0);
    
    const startTime = Date.now();
    const duration = ANIMATION_DURATION;
    
    const animateTransitionStep = () => {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(1, elapsed / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        
        // Slide in from correct direction
        newModel.position.x = startX * (1 - eased);
        
        if (oldModel) {
            oldModel.position.x = endX * eased;
        }
        
        if (progress < 1) {
            requestAnimationFrame(animateTransitionStep);
        } else {
            if (oldModel) scene.remove(oldModel);
            currentModel = newModel;
            currentModel.position.set(0, 0, 0);
            currentModelIndex = index;
            isCustomModel = false;
            
            document.getElementById('modelName').textContent = targetModel.name;
            updateModelButtons(index);
            showLoading(false);
            isAnimating = false;
            console.log('Transition done');
        }
    };
    
    animateTransitionStep();
}

function prepareModel(model) {
    // Scale and center
    const box = new THREE.Box3().setFromObject(model);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);
    const scale = 4 / maxDim;
    model.scale.setScalar(scale);
    model.position.sub(center.multiplyScalar(scale));
    
    // Apply materials - preserve textures
    model.traverse((child) => {
        if (child.isMesh && child.material) {
            // Clone the material to preserve textures but update properties
            const oldMat = child.material;
            child.material = new THREE.MeshStandardMaterial({
                map: oldMat.map || null,
                color: oldMat.color ? oldMat.color.clone() : 0xffffff,
                metalness: 0.4,
                roughness: 0.3
            });
        }
    });
}

function centerModel(model) {
    const box = new THREE.Box3().setFromObject(model);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);
    const scale = 2 / maxDim;
    model.scale.setScalar(scale);
    model.position.sub(center.multiplyScalar(scale));
}

function navigateModel(direction) {
    // If custom model, switch back to default models first
    if (isCustomModel) {
        isCustomModel = false;
        currentModelIndex = 0;
    }
    if (isAnimating) return;
    
    const newIndex = (currentModelIndex + direction + models.length) % models.length;
    
    console.log('navigateModel:', direction, '-> index:', newIndex);
    
    // Simple direction: next button always goes right, prev button always goes left
    const moveDirection = direction > 0 ? 'next' : 'prev';
    
    loadModel(newIndex, moveDirection);
}

function updateModelButtons(activeIndex) {
    document.querySelectorAll('.model-btn[data-model]').forEach((btn, idx) => {
        btn.classList.toggle('active', idx === activeIndex);
    });
}

function handleControl(control, btn) {
    switch(control) {
        case 'rotation':
            isRotating = !isRotating;
            btn.classList.toggle('active', isRotating);
            break;
            
        case 'wireframe':
            isWireframe = !isWireframe;
            btn.classList.toggle('active', isWireframe);
            toggleWireframeMode();
            break;
            
        case 'light':
            isLightOn = !isLightOn;
            btn.classList.toggle('active', isLightOn);
            scene.children.forEach(child => {
                /*
                if (child.isLight) {
                    child.visible = isLightOn;
                }
                */
                if (child.isLight && child instanceof THREE.AmbientLight) {
                    child.visible = true;
                } else if (child.isLight) {
                    child.visible = isLightOn;
                }
            });
            break;
            
        case 'animation':
            btn.classList.toggle('active');
            isAnimating = !isAnimating;
            if (mixer) {
                if (isAnimating) {
                    mixer.timeScale = 1;
                } else {
                    mixer.timeScale = 0;
                }
            }
            break;
            
        case 'back':
            // Back view - model back side facing camera
            if (currentModel) {
                currentModel.rotation.set(0, Math.PI, 0);
            }
            camera.position.set(0, 0, 5);
            break;
            
        case 'front':
            // Front view - model front facing camera
            if (currentModel) {
                currentModel.rotation.set(0, 0, 0);
            }
            camera.position.set(0, 0, 5);
            break;
            
        case 'top':
            // Top view - model top facing camera
            if (currentModel) {
                currentModel.rotation.set(Math.PI/2, 0, 0);
            }
            camera.position.set(0, 0, 5);
            break;
            
        case 'bottom':
            // Bottom view - model bottom facing camera
            if (currentModel) {
                currentModel.rotation.set(-Math.PI/2, 0, 0);
            }
            camera.position.set(0, 0, 5);
            break;
    }
}

function toggleWireframeMode() {
    if (!currentModel) return;
    
    currentModel.traverse((child) => {
        if (child.isMesh) {
            if (isWireframe) {
                originalMaterials.set(child, child.material);
                child.material = wireframeMaterial;
            } else {
                const original = originalMaterials.get(child);
                if (original) child.material = original;
            }
        }
    });
}

function showLoading(show) {
    document.querySelector('.loading-overlay').classList.toggle('active', show);
}

function onWindowResize() {
    const wrapper = document.querySelector('.canvas-wrapper');
    const width = wrapper.clientWidth;
    const height = wrapper.clientHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
}

function animate() {
    requestAnimationFrame(animate);
    
    if (currentModel) {
        // Apply inertia when not dragging (works even with auto rotation off)
        if (isDragging) {
            // Paused while dragging
        } else if (inertiaVelocity.x !== 0 || inertiaVelocity.y !== 0 || inertiaVelocity.z !== 0) {
            const euler = new THREE.Euler(inertiaVelocity.x, inertiaVelocity.y, inertiaVelocity.z, 'XYZ');
            const quaternion = new THREE.Quaternion().setFromEuler(euler);
            currentModel.quaternion.premultiply(quaternion);
            
            inertiaVelocity.x *= INERTIA_DAMPING;
            inertiaVelocity.y *= INERTIA_DAMPING;
            inertiaVelocity.z *= INERTIA_DAMPING;
            
            if (Math.abs(inertiaVelocity.x) < 0.0001 && Math.abs(inertiaVelocity.y) < 0.0001 && Math.abs(inertiaVelocity.z) < 0.0001) {
                inertiaVelocity.x = 0;
                inertiaVelocity.y = 0;
                inertiaVelocity.z = 0;
            }
        } else if (isRotating) {
            // Auto rotation only when no inertia remaining
            currentModel.rotation.y += 0.008;
        }
    }
    
    if (mixer) {
        mixer.update(0.016);
    }
    
    updateLightsToCamera();
    
    renderer.render(scene, camera);
}

function updateLightsToCamera() {
    if (!camera || !scene || !light) return;
    
    // Main light - top-left of camera view
    const mainLightPos = new THREE.Vector3(-3, 4, 3);
    mainLightPos.applyQuaternion(camera.quaternion);
    mainLightPos.add(camera.position);
    light.position.copy(mainLightPos);
    
    // Fill light - right side
    const fillLightPos = new THREE.Vector3(4, 2, 2);
    fillLightPos.applyQuaternion(camera.quaternion);
    fillLightPos.add(camera.position);
    light2.position.copy(fillLightPos);
    
    // Rim light - behind
    const rimPos = new THREE.Vector3(0, 1, -4);
    rimPos.applyQuaternion(camera.quaternion);
    rimPos.add(camera.position);
    light3.position.copy(rimPos);
    
    // Top light - above camera
    const topPos = new THREE.Vector3(0, 5, 0);
    topPos.applyQuaternion(camera.quaternion);
    topPos.add(camera.position);
    light4.position.copy(topPos);
    light4.target.position.set(0, 0, 0);
}

// Wait for Three.js modules to be loaded, then initialize
function startApp() {
    let attempts = 0;
    const checkAndInit = () => {
        attempts++;
        // Check if THREE is loaded and has the required functionality
        if (typeof THREE === 'undefined' || typeof THREE.Scene === 'undefined') {
            if (attempts < 50) {
                setTimeout(checkAndInit, 100);
            }
            return;
        }
        
        // Three.js is loaded, now initialize
        try {
            init();
            
            // Load initial model after a short delay to ensure scene is ready
            setTimeout(() => {
                if (!currentModel) {
                    loadModel(0);
                }
            }, 300);
            
            animate();
        } catch(e) {
            console.error('Init error:', e);
            if (attempts < 50) {
                setTimeout(checkAndInit, 100);
            }
        }
    };
    checkAndInit();
}

startApp();