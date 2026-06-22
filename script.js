// Configuración
const totalSteps = 6; // Pasos activos del formulario (excluyendo éxito)
let currentStep = 1;

// URL del Script de Google Apps Script
// IMPORTANTE: Tienes que crear un nuevo proyecto en Google Apps Script, pegar el código de code.gs,
// desplegarlo como aplicación web y PEGAR AQUÍ LA URL "Web App URL"
const scriptURL = 'https://script.google.com/macros/s/AKfycbw3mNwPKMUoeycOSS89djcnhbYIyM1zU40j41kKYK7Gfzr8nHRe_RI47LB93Jl-OYth2w/exec';

function init() {
    updateProgress();
    // Initialize BFP state if already selected (e.g. reload)
    updateBFPImages();

    // --- LOCALSTORAGE LOGIC ---
    const savedName = localStorage.getItem('consulta_nombre');
    const savedEmail = localStorage.getItem('consulta_email');
    if (savedName) document.getElementById('nombre').value = savedName;
    if (savedEmail) document.getElementById('email').value = savedEmail;
}

function updateBFPImages() {
    const genero = document.querySelector('input[name="genero"]:checked');
    const containerHombre = document.getElementById('bfp-options-hombre');
    const containerMujer = document.getElementById('bfp-options-mujer');

    if (!genero) {
        // Ninguno seleccionado, ocultar ambos o mostrar mensaje
        containerHombre.style.display = 'none';
        containerMujer.style.display = 'none';
        return;
    }

    if (genero.value === 'hombre') {
        containerHombre.style.display = 'block';
        containerMujer.style.display = 'none';
        setupBFPSelection(containerHombre);
    } else {
        containerHombre.style.display = 'none';
        containerMujer.style.display = 'block';
        setupBFPSelection(containerMujer);
    }
}

function setupBFPSelection(container) {
    const options = container.querySelectorAll('.bfp-image-option');
    options.forEach(option => {
        // Remove old listeners to prevent duplicates (simple approach)
        // Ideally we would use named functions but this is safe here
        option.onclick = function () {
            // Remove 'selected' from all siblings
            options.forEach(opt => opt.classList.remove('selected'));
            // Add 'selected' to clicked
            this.classList.add('selected');
            // Check the radio input
            const radio = this.parentElement.querySelector('input[type="radio"]');
            if (radio) radio.checked = true;
        };
    });
}

function nextStep() {
    if (!validateStep(currentStep)) return;

    let next = currentStep + 1;
    
    if (currentStep === 3) {
        const objetivo = document.getElementById('objetivoSelect').value;
        if (objetivo !== 'Perder Grasa' && objetivo !== 'Ganar Músculo') {
            next = 5;
        }
    }

    if (next <= totalSteps) {
        changeStep(next);
        // Scroll al top suavizado (Mejorado para móviles)
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
}

function prevStep() {
    let prev = currentStep - 1;

    if (currentStep === 5) {
        const objetivo = document.getElementById('objetivoSelect') ? document.getElementById('objetivoSelect').value : '';
        if (objetivo !== 'Perder Grasa' && objetivo !== 'Ganar Músculo') {
            prev = 3;
        }
    }

    if (prev >= 1) {
        changeStep(prev);
    }
}

function changeStep(newStep) {
    // Ocultar actual
    document.querySelector(`.step[data-step="${currentStep}"]`).classList.remove('active');

    // Mostrar nueva
    currentStep = newStep;
    document.querySelector(`.step[data-step="${currentStep}"]`).classList.add('active');

    updateProgress();
}

function updateProgress() {
    let visualStep = currentStep;
    let visualTotal = totalSteps;
    
    const objetivo = document.getElementById('objetivoSelect');
    if (objetivo && objetivo.value && objetivo.value !== 'Perder Grasa' && objetivo.value !== 'Ganar Músculo') {
        visualTotal = totalSteps - 1;
        if (currentStep > 4) {
            visualStep = currentStep - 1;
        }
    }

    const percent = ((visualStep - 1) / (visualTotal - 1)) * 100;
    document.getElementById('progressBar').style.width = `${percent}%`;

    let label = '';
    if (currentStep === 1) label = 'Contacto';
    if (currentStep === 2) label = 'Datos Personales';
    if (currentStep === 3) label = 'Objetivos';
    if (currentStep === 4) label = '% Grasa Corporal';
    if (currentStep === 5) label = 'Salud & Hábitos';
    if (currentStep === 6) label = 'Confirmar';

    document.getElementById('stepLabel').innerText = label;
    document.getElementById('stepCount').innerText = `Paso ${visualStep} de ${visualTotal}`;
}

function validateStep(step) {
    const activeDiv = document.querySelector(`.step[data-step="${step}"]`);
    const inputs = activeDiv.querySelectorAll('input[required], select[required], textarea[required]');
    let isValid = true;
    const checkedRadios = new Set();

    inputs.forEach(input => {
        if (input.type === 'radio') {
            if (!checkedRadios.has(input.name)) {
                checkedRadios.add(input.name);
                const radioGroup = activeDiv.querySelectorAll(`input[name="${input.name}"]`);
                const isChecked = Array.from(radioGroup).some(radio => radio.checked);
                if (!isChecked) {
                    isValid = false;
                    const container = input.closest('.radio-group') || input.parentElement;
                    container.classList.add('shake');
                    setTimeout(() => container.classList.remove('shake'), 500);
                }
            }
        } else if (!input.checkValidity()) {
            isValid = false;
            input.style.borderColor = '#ef4444';
            input.classList.add('shake');
            setTimeout(() => input.classList.remove('shake'), 500);
        } else {
            input.style.borderColor = '#e2e8f0';
        }
    });

    return isValid;
}

document.getElementById('checkinForm').addEventListener('submit', function (e) {
    e.preventDefault();

    // --- LOCALSTORAGE SAVE ---
    const nameVal = document.getElementById('nombre').value;
    const emailVal = document.getElementById('email').value;
    localStorage.setItem('consulta_nombre', nameVal);
    localStorage.setItem('consulta_email', emailVal);

    // Si el usuario no ha puesto la URL aún, avisar (solo para pruebas locales)
    if (scriptURL.includes('PEGAR_AQUI')) {
        alert("¡Falta configurar la URL del script! Revisa las instrucciones en code.gs");
        // Simulamos éxito para ver la pantalla final
        showSuccess();
        return;
    }

    const btn = document.getElementById('submitBtn');
    const originalText = btn.innerText;

    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Enviando datos...';

    const formData = new FormData(this);

    fetch(scriptURL, { method: 'POST', body: formData })
        .then(response => {
            showSuccess();
            btn.disabled = false;
            btn.innerText = originalText;
        })
        .catch(error => {
            alert('Hubo un error al enviar. Por favor intenta de nuevo.');
            btn.disabled = false;
            btn.innerText = originalText;
            console.error('Error!', error.message);
        });
});

function showSuccess() {
    document.querySelector(`.step[data-step="${currentStep}"]`).classList.remove('active');
    document.getElementById('progressBox').style.display = 'none';
    document.getElementById('successStep').classList.add('active');
    document.getElementById('successStep').style.display = 'block';

    const urlParams = new URLSearchParams(window.location.search);
    const yaAgendado = urlParams.get('agendado') === 'true';

    const nombre = document.getElementById('nombre').value || "Alumno";
    let objetivo = "Transformación";
    const objetivoSelect = document.querySelector('select[name="objetivo"]');
    if (objetivoSelect) objetivo = objetivoSelect.value;

    let mensaje = "";

    if (yaAgendado) {
        // Modo "Paciente ya agendado por WhatsApp"
        const calWidget = document.getElementById('calWidgetContainer');
        if(calWidget) calWidget.style.display = 'none';
        
        const title = document.querySelector('#successStep h2');
        if(title) title.innerText = '¡Datos recibidos! ✅';
        
        const desc = document.querySelector('#successStep .description');
        if(desc) desc.innerHTML = 'Tus respuestas se han guardado en tu expediente. Como ya tenemos nuestro turno agendado, solo presiona el botón de abajo para avisarme y volver al chat.';
        
        document.getElementById('whatsappBtn').innerText = '📲 Ya completé todo, volver a WhatsApp';
        
        mensaje = `Hola Germán, ya completé mi formulario previo a la consulta. Soy ${nombre} 👋.`;
    } else {
        // Modo normal "Paciente nuevo de Instagram/Web"
        mensaje = `Hola Germán, completé el test y agendé mi sesión gratuita. Soy ${nombre} 👋. Mi objetivo es ${objetivo}`;
        const bfpInput = document.querySelector('input[name="bfp_objetivo"]');
        if (bfpInput && bfpInput.value) {
            mensaje += ` y aspiro a un ${bfpInput.value}% de grasa corporal`;
        }
    }

    const testimonialsContainer = document.getElementById('testimonialsContainer');
    if (testimonialsContainer) {
        let genero = '';
        const generoRadios = document.getElementsByName('genero');
        for (let r of generoRadios) { if(r.checked) genero = r.value; }
        
        if (genero === 'Hombre' && (objetivo === 'Perder Grasa' || objetivo === 'Ganar Músculo')) {
            testimonialsContainer.style.display = 'block';
        }
    }

    const telefono = "5493812078853";
    const url = `https://wa.me/${telefono}?text=${encodeURIComponent(mensaje)}`;

    document.getElementById('whatsappBtn').href = url;
}

init();
