use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub fn calculate_distance(lat1: f64, lon1: f64, lat2: f64, lon2: f64) -> f64 {
    let r = 6371.0;
    let d_lat = (lat2 - lat1).to_radians();
    let d_lon = (lon2 - lon1).to_radians();
    
    let a = (d_lat / 2.0).sin().powi(2) +
            lat1.to_radians().cos() * lat2.to_radians().cos() *
            (d_lon / 2.0).sin().powi(2);
    
    let c = 2.0 * a.sqrt().atan2((1.0 - a).sqrt());
    r * c
}

#[wasm_bindgen]
pub fn calculate_average(values: &[f64]) -> f64 {
    values.iter().sum::<f64>() / values.len() as f64
}