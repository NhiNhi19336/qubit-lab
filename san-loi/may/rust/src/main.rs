// may-rust <máy> <thư mục> [từ tệp thứ]: chạy k0..k7, m của mọi .wasm, in như may/chay.js
use std::io::Write;
const NAMES: [&str; 9] = ["k0", "k1", "k2", "k3", "k4", "k5", "k6", "k7", "m"];
type R = Result<Vec<Option<Option<i64>>>, String>; // None: không có hàm; Some(None): bẫy
fn wt(kind: &str) -> Box<dyn Fn(&[u8]) -> R> {
    use wasmtime::*;
    let mut c = Config::new();
    match kind {
        "wt-opt" => { c.cranelift_opt_level(OptLevel::Speed); }
        "wt-none" => { c.cranelift_opt_level(OptLevel::None); }
        "wt-winch" => { c.strategy(Strategy::Winch); }
        "wt-pulley" => { c.target("pulley64").unwrap(); }
        _ => panic!("máy?"),
    }
    let e = Engine::new(&c).unwrap();
    Box::new(move |b| {
        let m = Module::new(&e, b).map_err(|x| format!("{x:#}"))?;
        let mut s = Store::new(&e, ());
        let i = Instance::new(&mut s, &m, &[]).map_err(|x| format!("{x:#}"))?;
        Ok(NAMES.iter().map(|n| { let f = i.get_typed_func::<(), i64>(&mut s, n).ok()?; Some(f.call(&mut s, ()).ok()) }).collect())
    })
}
fn wi() -> Box<dyn Fn(&[u8]) -> R> {
    use wasmi::*;
    let e = Engine::default();
    Box::new(move |b| {
        let m = Module::new(&e, b).map_err(|x| x.to_string())?;
        let mut s = Store::new(&e, ());
        let i = Linker::<()>::new(&e).instantiate_and_start(&mut s, &m).map_err(|x| x.to_string())?;
        Ok(NAMES.iter().map(|n| { let f = i.get_typed_func::<(), i64>(&s, n).ok()?; Some(f.call(&mut s, ()).ok()) }).collect())
    })
}
fn wr(kind: &str) -> Box<dyn Fn(&[u8]) -> R> {
    use wasmer::*;
    let single = kind == "wr-single";
    Box::new(move |b| {
        let mut s = if single { Store::new(sys::Singlepass::default()) } else { Store::new(sys::Cranelift::default()) };
        let m = Module::new(&s, b).map_err(|x| x.to_string())?;
        let i = Instance::new(&mut s, &m, &imports! {}).map_err(|x| x.to_string())?;
        Ok(NAMES.iter().map(|n| { let f = i.exports.get_typed_function::<(), i64>(&s, n).ok()?; Some(f.call(&mut s).ok()) }).collect())
    })
}
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let run = if a[1] == "wasmi" { wi() } else if a[1].starts_with("wr") { wr(&a[1]) } else { wt(&a[1]) };
    let skip: usize = a.get(3).map(|x| x.parse().unwrap()).unwrap_or(0);
    let mut fs: Vec<_> = std::fs::read_dir(&a[2]).unwrap().map(|x| x.unwrap().path()).filter(|p| p.extension().is_some_and(|e| e == "wasm")).collect();
    fs.sort();
    for p in fs.iter().skip(skip) {
        let b = std::fs::read(p).unwrap();
        print!("{}", p.file_stem().unwrap().to_str().unwrap());
        std::io::stdout().flush().unwrap();
        match run(&b) {
            Ok(v) => println!("{}", v.iter().map(|x| match x { None => " -".into(), Some(None) => " T".into(), Some(Some(y)) => format!(" {:x}", *y as u64) }).collect::<String>()),
            Err(e) => println!(" LOI {}", e.replace('\n', " ")),
        }
    }
}
