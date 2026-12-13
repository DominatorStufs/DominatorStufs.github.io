//! Small, dependency-free motion kernel compiled to WebAssembly for the portfolio.
//! Keeping the interpolation here makes it easy to extend the scene in Rust.
#[no_mangle]
pub extern "C" fn smooth(current: f32, target: f32, easing: f32) -> f32 {
    current + (target - current) * easing.clamp(0.0, 1.0)
}

#[no_mangle]
pub extern "C" fn advance(angle: f32, speed: f32) -> f32 {
    (angle + speed) % (core::f32::consts::PI * 2.0)
}
