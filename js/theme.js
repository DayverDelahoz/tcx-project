// Theme toggle functionality
document.addEventListener('DOMContentLoaded', () => {
    const toggleButton = document.getElementById('toggle-theme');
    
    // Verificar si hay un tema guardado en localStorage
    const currentTheme = localStorage.getItem('theme');
    if (currentTheme === 'dark') {
        document.body.classList.add('dark-mode');
        toggleButton.textContent = '☀️';
    }
    
    // Manejar el click del botón
    toggleButton.addEventListener('click', () => {
        document.body.classList.toggle('dark-mode');
        
        // Cambiar el icono del botón
        if (document.body.classList.contains('dark-mode')) {
            toggleButton.textContent = '☀️';
            localStorage.setItem('theme', 'dark');
        } else {
            toggleButton.textContent = '🌙';
            localStorage.setItem('theme', 'light');
        }
    });
});