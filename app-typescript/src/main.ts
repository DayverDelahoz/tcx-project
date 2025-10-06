import { ActivityData, Trackpoint, PerformanceMetrics, HeartRateZones } from './types.js';

// Chart.js se carga desde CDN en el HTML
declare const Chart: any;

class TCXPerformanceAnalyzer {
    private activityData: ActivityData | null = null;
    private speedChart: any = null;
    private heartRateChart: any = null;

    constructor() {
        this.setupEventListeners();
    }

    private setupEventListeners(): void {
        const fileInput = document.getElementById('tcxFile') as HTMLInputElement;
        fileInput?.addEventListener('change', (e) => this.handleFileUpload(e));
    }

    private handleFileUpload(event: Event): void {
        const input = event.target as HTMLInputElement;
        const file = input.files?.[0];
        
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const xmlText = e.target?.result as string;
                this.parseTCX(xmlText);
            } catch (error) {
                alert(`Error al procesar el archivo: ${(error as Error).message}`);
            }
        };
        reader.readAsText(file);
    }

    private parseTCX(xmlText: string): void {
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(xmlText, "text/xml");

        const activity = xmlDoc.getElementsByTagName('Activity')[0];
        if (!activity) throw new Error('No se encontró información de actividad');

        const sport = activity.getAttribute('Sport') || 'Desconocido';
        const lap = xmlDoc.getElementsByTagName('Lap')[0];
        
        const totalTime = parseFloat(lap?.getElementsByTagName('TotalTimeSeconds')[0]?.textContent || '0');
        const totalDistance = parseFloat(lap?.getElementsByTagName('DistanceMeters')[0]?.textContent || '0');
        const calories = parseInt(lap?.getElementsByTagName('Calories')[0]?.textContent || '0');
        const avgHR = parseInt(lap?.getElementsByTagName('AverageHeartRateBpm')[0]?.getElementsByTagName('Value')[0]?.textContent || '0');
        const maxHR = parseInt(lap?.getElementsByTagName('MaximumHeartRateBpm')[0]?.getElementsByTagName('Value')[0]?.textContent || '0');
        const maxSpeed = parseFloat(lap?.getElementsByTagName('MaximumSpeed')[0]?.textContent || '0');

        const trackpointElements = xmlDoc.getElementsByTagName('Trackpoint');
        const trackpoints: Trackpoint[] = [];

        for (let i = 0; i < trackpointElements.length; i++) {
            const tp = trackpointElements[i];
            const timeEl = tp.getElementsByTagName('Time')[0];
            const latEl = tp.getElementsByTagName('LatitudeDegrees')[0];
            const lngEl = tp.getElementsByTagName('LongitudeDegrees')[0];
            const altEl = tp.getElementsByTagName('AltitudeMeters')[0];
            const distEl = tp.getElementsByTagName('DistanceMeters')[0];
            const hrEl = tp.getElementsByTagName('Value')[0];

            if (timeEl && latEl && lngEl && distEl) {
                trackpoints.push({
                    time: new Date(timeEl.textContent!),
                    position: {
                        lat: parseFloat(latEl.textContent!),
                        lng: parseFloat(lngEl.textContent!)
                    },
                    altitude: altEl ? parseFloat(altEl.textContent!) : null,
                    distance: parseFloat(distEl.textContent!),
                    heartRate: hrEl ? parseInt(hrEl.textContent!) : null
                });
            }
        }

        this.activityData = {
            sport,
            totalTime,
            totalDistance,
            calories,
            avgHeartRate: avgHR,
            maxHeartRate: maxHR,
            maxSpeed,
            trackpoints
        };

        this.calculateAndDisplay();
    }

    private calculateAndDisplay(): void {
        if (!this.activityData) return;

        const metrics = this.calculateMetrics();
        this.displayMetrics(metrics);
        this.createCharts();
    }

    private calculateMetrics(): PerformanceMetrics {
        if (!this.activityData) throw new Error('No hay datos');

        const { totalTime, totalDistance, trackpoints, avgHeartRate, maxHeartRate, calories } = this.activityData;
        
        // Calcular pace (min/km)
        const avgPace = (totalTime / 60) / (totalDistance / 1000);
        
        // Velocidad promedio (km/h)
        const avgSpeed = (totalDistance / 1000) / (totalTime / 3600);
        
        // Ganancia de elevación
        let elevationGain = 0;
        for (let i = 1; i < trackpoints.length; i++) {
            if (trackpoints[i].altitude && trackpoints[i - 1].altitude) {
                const diff = trackpoints[i].altitude! - trackpoints[i - 1].altitude!;
                if (diff > 0) elevationGain += diff;
            }
        }
        
        // Calorías por km
        const caloriesPerKm = calories / (totalDistance / 1000);
        
        // Zonas de ritmo cardíaco
        const zones = this.calculateHeartRateZones(trackpoints, maxHeartRate);

        return {
            avgPace,
            avgSpeed,
            avgHeartRate,
            maxHeartRate,
            totalElevationGain: elevationGain,
            caloriesPerKm,
            heartRateZones: zones
        };
    }

    private calculateHeartRateZones(trackpoints: Trackpoint[], maxHR: number): HeartRateZones {
        const zones = { zone1: 0, zone2: 0, zone3: 0, zone4: 0, zone5: 0 };
        let validPoints = 0;

        trackpoints.forEach(tp => {
            if (!tp.heartRate) return;
            validPoints++;
            const hrPercent = (tp.heartRate / maxHR) * 100;
            
            if (hrPercent < 60) zones.zone1++;
            else if (hrPercent < 70) zones.zone2++;
            else if (hrPercent < 80) zones.zone3++;
            else if (hrPercent < 90) zones.zone4++;
            else zones.zone5++;
        });

        // Convertir a porcentajes
        Object.keys(zones).forEach(key => {
            zones[key as keyof HeartRateZones] = (zones[key as keyof HeartRateZones] / validPoints) * 100;
        });

        return zones;
    }

    private displayMetrics(metrics: PerformanceMetrics): void {
        document.getElementById('stats')!.classList.remove('hidden');
        
        document.getElementById('avgPace')!.textContent = `${metrics.avgPace.toFixed(2)} min/km`;
        document.getElementById('avgSpeed')!.textContent = `${metrics.avgSpeed.toFixed(2)} km/h`;
        document.getElementById('avgHR')!.textContent = `${metrics.avgHeartRate} bpm`;
        document.getElementById('maxHR')!.textContent = `${metrics.maxHeartRate} bpm`;
        document.getElementById('elevation')!.textContent = `${metrics.totalElevationGain.toFixed(0)} m`;
        document.getElementById('calPerKm')!.textContent = `${metrics.caloriesPerKm.toFixed(0)} kcal/km`;
        
        // Mostrar zonas cardíacas
        const zonesContainer = document.getElementById('hrZones')!;
        zonesContainer.innerHTML = `
            <div class="zone">Zona 1 (50-60%): ${metrics.heartRateZones.zone1.toFixed(1)}%</div>
            <div class="zone">Zona 2 (60-70%): ${metrics.heartRateZones.zone2.toFixed(1)}%</div>
            <div class="zone">Zona 3 (70-80%): ${metrics.heartRateZones.zone3.toFixed(1)}%</div>
            <div class="zone">Zona 4 (80-90%): ${metrics.heartRateZones.zone4.toFixed(1)}%</div>
            <div class="zone">Zona 5 (90-100%): ${metrics.heartRateZones.zone5.toFixed(1)}%</div>
        `;
    }

    private createCharts(): void {
        if (!this.activityData) return;

        const { trackpoints } = this.activityData;
        
        // Calcular velocidad para cada punto
        const speeds: number[] = [];
        const hrs: number[] = [];
        const times: string[] = [];

        for (let i = 1; i < trackpoints.length; i++) {
            const timeDiff = (trackpoints[i].time.getTime() - trackpoints[i - 1].time.getTime()) / 1000; // segundos
            const distDiff = trackpoints[i].distance - trackpoints[i - 1].distance; // metros
            const speed = (distDiff / timeDiff) * 3.6; // km/h
            
            speeds.push(speed);
            hrs.push(trackpoints[i].heartRate || 0);
            times.push(trackpoints[i].time.toLocaleTimeString());
        }

        // Gráfico de velocidad
        this.createSpeedChart(times, speeds);
        
        // Gráfico de ritmo cardíaco
        this.createHeartRateChart(times, hrs);
    }

    private createSpeedChart(labels: string[], data: number[]): void {
        const ctx = document.getElementById('speedChart') as HTMLCanvasElement;
        
        if (this.speedChart) this.speedChart.destroy();
        
        this.speedChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels.filter((_, i) => i % 5 === 0), // Cada 5 puntos
                datasets: [{
                    label: 'Velocidad (km/h)',
                    data: data.filter((_, i) => i % 5 === 0),
                    borderColor: '#4299e1',
                    backgroundColor: 'rgba(66, 153, 225, 0.1)',
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false
            }
        });
    }

    private createHeartRateChart(labels: string[], data: number[]): void {
        const ctx = document.getElementById('hrChart') as HTMLCanvasElement;
        
        if (this.heartRateChart) this.heartRateChart.destroy();
        
        this.heartRateChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels.filter((_, i) => i % 5 === 0),
                datasets: [{
                    label: 'Ritmo Cardíaco (bpm)',
                    data: data.filter((_, i) => i % 5 === 0),
                    borderColor: '#f56565',
                    backgroundColor: 'rgba(245, 101, 101, 0.1)',
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false
            }
        });
    }
}

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    new TCXPerformanceAnalyzer();
});