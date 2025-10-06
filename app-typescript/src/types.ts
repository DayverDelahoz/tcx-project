// Definiciones de tipos para datos TCX

export interface Position {
    lat: number;
    lng: number;
}

export interface Trackpoint {
    time: Date;
    position: Position;
    altitude: number | null;
    distance: number;
    heartRate: number | null;
    speed?: number;
}

export interface ActivityData {
    sport: string;
    totalTime: number;
    totalDistance: number;
    calories: number;
    avgHeartRate: number;
    maxHeartRate: number;
    maxSpeed: number;
    trackpoints: Trackpoint[];
}

export interface PerformanceMetrics {
    avgPace: number;          // min/km
    avgSpeed: number;         // km/h
    avgHeartRate: number;     // bpm
    maxHeartRate: number;     // bpm
    totalElevationGain: number; // metros
    caloriesPerKm: number;
    heartRateZones: HeartRateZones;
}

export interface HeartRateZones {
    zone1: number; // % tiempo en zona 1 (50-60% max)
    zone2: number; // % tiempo en zona 2 (60-70% max)
    zone3: number; // % tiempo en zona 3 (70-80% max)
    zone4: number; // % tiempo en zona 4 (80-90% max)
    zone5: number; // % tiempo en zona 5 (90-100% max)
}

export interface ChartData {
    labels: string[];
    datasets: ChartDataset[];
}

export interface ChartDataset {
    label: string;
    data: number[];
    borderColor: string;
    backgroundColor: string;
    tension: number;
}