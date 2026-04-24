const steps = [
    { id: 'step1', main: 'Conectando', sub: 'Estabelecendo conexão segura com o servidor...' },
    { id: 'step2', main: 'Validando', sub: 'Verificando sua identidade no Discord...' },
    { id: 'step3', main: 'Autorizando', sub: 'Aplicando permissões e cargos...' }
];

let currentStep = 0;

function updateStep(stepIndex) {
    document.querySelectorAll('.step').forEach(step => {
        step.classList.remove('active', 'done');
    });
    
    for (let i = 0; i < stepIndex; i++) {
        document.getElementById(steps[i].id).classList.add('done');
    }
    
    if (stepIndex < steps.length) {
        document.getElementById(steps[stepIndex].id).classList.add('active');
        document.getElementById('main-status').textContent = steps[stepIndex].main;
        document.getElementById('sub-status').textContent = steps[stepIndex].sub;
    } else {
        document.getElementById('main-status').textContent = 'Autorização Concedida';
        document.getElementById('sub-status').textContent = 'Redirecionando para o servidor...';
        setTimeout(() => {
            window.location.href = 'https://discord.gg/seu-servidor';
        }, 2000);
        return;
    }
    
    setTimeout(() => {
        currentStep++;
        updateStep(currentStep);
    }, 2000);
}

updateStep(0);