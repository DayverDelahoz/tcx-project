// TCX Route Mapper - JavaScript Implementation
class TCXMapper {
    constructor() {
        this.map = null;
        this.routeLayer = null;
        this.routeData = null;
        this.initMap();
        this.setupEventListeners();
    }

    initMap() {
        // Inicializar mapa centrado en Oviedo
        this.map = L.map('map').setView([43.361389, -5.845000], 13);
        
        // Añadir tiles de OpenStreetMap
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors'
        }).addTo(this.map);
    }

    setupEventListeners() {
        const fileInput = document.getElementById('tcxFile');
        const centerMapBtn = document.getElementById('centerMap');
        const toggleRouteBtn = document.getElementById('toggleRoute');

        fileInput.addEventListener('change', (event) => {
            this.handleFileUpload(event);
        });

        centerMapBtn.addEventListener('click', () => {
            this.centerMapOnRoute();
        });

        toggleRouteBtn.addEventListener('click', () => {
            this.toggleRouteVisibility();
        });
    }

    handleFileUpload(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                this.parseTCX(e.target.result);
            } catch (error) {
                alert('Error al procesar el archivo TCX: ' + error.message);
            }
        };
        reader.readAsText(file);
    }

    parseTCX(xmlText) {
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(xmlText, "text/xml");

        // Verificar errores de parsing
        const parserError = xmlDoc.getElementsByTagName('parsererror');
        if (parserError.length > 0) {
            throw new Error('Archivo XML inválido');
        }

        // Extraer información básica
        const activity = xmlDoc.getElementsByTagName('Activity')[0];
        if (!activity) {
            throw new Error('No se encontró información de actividad');
        }

        const sport = activity.getAttribute('Sport') || 'Desconocido';
        const lap = xmlDoc.getElementsByTagName('Lap')[0];
        
        let totalTime = 0;
        let distance = 0;
        
        if (lap) {
            totalTime = parseFloat(lap.getElementsByTagName('TotalTimeSeconds')[0]?.textContent || 0);
            distance = parseFloat(lap.getElementsByTagName('DistanceMeters')[0]?.textContent || 0);
        }

        // Extraer trackpoints
        const trackpoints = xmlDoc.getElementsByTagName('Trackpoint');
        const routePoints = [];

        for (let i = 0; i < trackpoints.length; i++) {
            const tp = trackpoints[i];
            const latElement = tp.getElementsByTagName('LatitudeDegrees')[0];
            const lonElement = tp.getElementsByTagName('LongitudeDegrees')[0];
            const timeElement = tp.getElementsByTagName('Time')[0];
            const altElement = tp.getElementsByTagName('AltitudeMeters')[0];
            const hrElement = tp.getElementsByTagName('Value')[0];

            if (latElement && lonElement) {
                const point = {
                    lat: parseFloat(latElement.textContent),
                    lng: parseFloat(lonElement.textContent),
                    time: timeElement ? timeElement.textContent : null,
                    altitude: altElement ? parseFloat(altElement.textContent) : null,
                    heartRate: hrElement ? parseInt(hrElement.textContent) : null
                };
                routePoints.push(point);
            }
        }

        if (routePoints.length === 0) {
            throw new Error('No se encontraron puntos GPS válidos');
        }

        // Guardar datos de la ruta
        this.routeData = {
            sport,
            totalTime,
            distance,
            points: routePoints
        };

        // Actualizar interfaz
        this.updateRouteInfo();
        this.displayRouteOnMap();
    }

    updateRouteInfo() {
        const { sport, totalTime, distance, points } = this.routeData;
        
        // Mostrar panel de información
        document.getElementById('route-info').classList.remove('hidden');
        
        // Actualizar valores
        document.getElementById('sport').textContent = sport;
        document.getElementById('distance').textContent = `${(distance / 1000).toFixed(2)} km`;
        document.getElementById('time').textContent = this.formatTime(totalTime);
        document.getElementById('points').textContent = points.length;
    }

    formatTime(seconds) {
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        const secs = Math.floor(seconds % 60);
        
        if (hours > 0) {
            return `${hours}h ${minutes}m ${secs}s`;
        } else {
            return `${minutes}m ${secs}s`;
        }
    }

    displayRouteOnMap() {
        const { points } = this.routeData;
        
        // Limpiar todas las capas del mapa excepto los tiles
        this.map.eachLayer((layer) => {
            if (layer instanceof L.Marker || layer instanceof L.Polyline) {
                this.map.removeLayer(layer);
            }
        });

        // Crear array de coordenadas para Leaflet
        const latlngs = points.map(point => [point.lat, point.lng]);

        // Crear la ruta con color azul
        this.routeLayer = L.polyline(latlngs, {
            color: '#4299e1',
            weight: 4,
            opacity: 0.8
        }).addTo(this.map);

        // Añadir marcadores de inicio y fin
        const startPoint = points[0];
        const endPoint = points[points.length - 1];

        // Marcador verde de inicio
        const startIcon = L.divIcon({
            className: 'custom-marker',
            html: '<div style="background: #48bb78; width: 24px; height: 24px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>',
            iconSize: [24, 24],
            iconAnchor: [12, 12]
        });

        L.marker([startPoint.lat, startPoint.lng], { icon: startIcon })
            .bindPopup('🚀 <strong>INICIO</strong>')
            .addTo(this.map);

        // Marcador rojo de fin
        const endIcon = L.divIcon({
            className: 'custom-marker',
            html: '<div style="background: #f56565; width: 24px; height: 24px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>',
            iconSize: [24, 24],
            iconAnchor: [12, 12]
        });

        L.marker([endPoint.lat, endPoint.lng], { icon: endIcon })
            .bindPopup('🏁 <strong>FIN</strong>')
            .addTo(this.map);

        // Actualizar información de trackpoints
        const totalTime = this.routeData.totalTime;
        const interval = totalTime / points.length;
        document.getElementById('trackpointInfo').textContent = 
            `Tu archivo tiene ${points.length} trackpoints = 1 punto cada ${Math.round(interval)} segundos durante ${this.formatTime(totalTime)}`;

        // Centrar mapa en la ruta
        this.centerMapOnRoute();
    }

    centerMapOnRoute() {
        if (this.routeLayer) {
            this.map.fitBounds(this.routeLayer.getBounds(), {
                padding: [20, 20]
            });
        }
    }

    toggleRouteVisibility() {
        if (this.routeLayer) {
            if (this.map.hasLayer(this.routeLayer)) {
                this.map.removeLayer(this.routeLayer);
            } else {
                this.map.addLayer(this.routeLayer);
            }
        }
    }
}

// Inicializar la aplicación cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    new TCXMapper();
});