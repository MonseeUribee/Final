console.log("app.js se está ejecutando", THREE);
console.log("THREE.REVISION =", THREE.REVISION);
console.log("OrbitControls en THREE:", "OrbitControls" in THREE);
console.log("GLTFLoader en THREE:", "GLTFLoader" in THREE);

// Crear escena
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb); // Cielo azul

// Cámara
const camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth / window.innerHeight,
    0.1,
    2000
);
camera.position.set(10, 12, 14);

// Renderer
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

// --- Controles (sin reventar si no existen)
let controls = null;

if (THREE.OrbitControls) {
    console.log("Usando THREE.OrbitControls");
    controls = new THREE.OrbitControls(camera, renderer.domElement);
} else if (typeof OrbitControls !== "undefined") {
    console.log("Usando OrbitControls global");
    controls = new OrbitControls(camera, renderer.domElement);
} else {
    console.warn("No se encontró OrbitControls. La cámara no será orbital.");
}

// Luces principales
const luzDir = new THREE.DirectionalLight(0xffffff, 1.2);
luzDir.position.set(15, 30, 10);
luzDir.castShadow = true;
scene.add(luzDir);

const luzAmb = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(luzAmb);

// --------------------------------------------------------
//  CARGAR GLB Y ANIMAR CONSTRUCCIÓN
// --------------------------------------------------------

let loader = null;

if (THREE.GLTFLoader) {
    console.log(" Usando THREE.GLTFLoader");
    loader = new THREE.GLTFLoader();
} else if (typeof GLTFLoader !== "undefined") {
    console.log(" Usando GLTFLoader global");
    loader = new GLTFLoader();
} else {
    console.warn("⚠ No se encontró GLTFLoader. No se cargará el modelo GLB.");
}

let partes = [];
let index = 0;

if (loader) {
    loader.load(
        "Pirámide_Chichen.glb",
        (gltf) => {
            console.log(" Modelo GLB cargado:", gltf);

            const model = gltf.scene;

            // ------------------------------------------------------
            //  1. ELIMINAR CUBOS NO DESEADOS DEL GLB
            // ------------------------------------------------------
            const eliminar = [];

            model.traverse(obj => {
                if (!obj.isMesh) return;

                const name = obj.name.toLowerCase();

                // a) nombres sospechosos
                if (name.includes("default") || name.includes("box")) {
                    eliminar.push(obj);
                    return;
                }

                // b) material rojo
                if (obj.material && obj.material.color) {
                    const { r, g, b } = obj.material.color;
                    if (r > 0.8 && g < 0.2 && b < 0.2) {
                        eliminar.push(obj);
                        return;
                    }
                }
            });

            eliminar.forEach(obj => obj.parent.remove(obj));
            console.log(" Objetos eliminados:", eliminar);

            // ------------------------------------------------------
            // 2. AÑADIR MODELO LIMPIO A LA ESCENA
            // ------------------------------------------------------
            scene.add(model);

            // ------------------------------------------------------
            // 3. BUSCAR COMPONENTES DE LA PIRÁMIDE
            // ------------------------------------------------------
            const buscar = (root, pred) => {
                const arr = [];
                root.traverse(o => {
                    if (pred(o)) arr.push(o);
                });
                return arr;
            };

            // Pisos
            const pisos = buscar(model, o =>
                o.name.toLowerCase().startsWith("plata")
            );

            // Escaleras
            const escaleras = buscar(model, o =>
                o.name.toLowerCase().startsWith("escalera")
            );

            // -----------------------------------------------------------------
            //  4. CÚPULA COMPLETA (todas las piezas: techo, paredes, cube.021...)
            // -----------------------------------------------------------------
            const cupula = [];
            model.traverse(obj => {
                const name = obj.name.toLowerCase();

                if (name.includes("cúpula") || name.includes("cupula")) {
                    cupula.push(obj);
                    return;
                }

                if (name.includes("diseño") || name.includes("diseno")) {
                    cupula.push(obj);
                    return;
                }

                if (name.includes("cube.021")) {
                    cupula.push(obj);
                    return;
                }
            });

            console.log(" Cúpula detectada:", cupula);

            // Ordenar pisos y escaleras
            pisos.sort((a, b) => a.name.localeCompare(b.name));
            escaleras.sort((a, b) => a.name.localeCompare(b.name));

            // Orden final de construcción
            partes = [...pisos, ...escaleras, ...cupula];

            // ------------------------------------------------------
            // 5. OCULTAR TODO PARA ANIMACIÓN DE CONSTRUCCIÓN
            // ------------------------------------------------------
            partes.forEach(p => (p.visible = false));

            console.log(" Partes para construcción:", partes);

            // Iniciar animación
            construirParte();
        },
        undefined,
        (err) => console.error(" Error cargando GLB:", err)
    );
}

// --------------------------------------------------------
// 6. ANIMACIÓN ITERATIVA: SE CONSTRUYE PISO POR PISO
// --------------------------------------------------------

function construirParte() {
    if (index >= partes.length) return;

    partes[index].visible = true;
    index++;

    setTimeout(construirParte, 400); // velocidad
}

// Render loop
function animate() {
    requestAnimationFrame(animate);

    if (controls) controls.update();

    renderer.render(scene, camera);
}

animate();

// Ajustar pantalla al cambiar tamaño
window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});
