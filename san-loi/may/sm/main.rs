// may-sm <base|ion> <thư mục> [từ tệp thứ]: SpiderMonkey (Firefox), in như chay.js
use mozjs::jsapi::{JSJitCompilerOption, OnNewGlobalHookOption};
use mozjs::jsval::UndefinedValue;
use mozjs::rooted;
use mozjs::rust::wrappers2::*;
use mozjs::rust::{evaluate_script, CompileOptionsWrapper, JSEngine, RealmOptions, Runtime, SIMPLE_GLOBAL_CLASS};
use std::{io::Write, ptr, ptr::NonNull};
const JS: &str = r#"(()=>{let o;try{const mod=new WebAssembly.Module(new Uint8Array(B));const x=new WebAssembly.Instance(mod).exports;o=[];
for(const n of ["k0","k1","k2","k3","k4","k5","k6","k7","m"])if(!x[n])o.push("-");else try{o.push(BigInt.asUintN(64,x[n]()).toString(16))}catch(e){o.push("T")}
}catch(e){o=["LOI",String(e.message).replace(/\s+/g," ")]}return o.join(" ")})()"#;
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let tu: usize = a.get(3).map_or(0, |s| s.parse().unwrap());
    let mut f: Vec<_> = std::fs::read_dir(&a[2]).unwrap().map(|e| e.unwrap().path()).filter(|p| p.extension().map_or(false, |x| x == "wasm")).collect();
    f.sort();
    let engine = JSEngine::init().unwrap();
    let mut rt = Runtime::new(engine.handle());
    let ion = a[1] == "ion";
    unsafe {
        JS_SetGlobalJitCompilerOption(rt.cx(), JSJitCompilerOption::JSJITCOMPILER_WASM_JIT_BASELINE, !ion as u32);
        JS_SetGlobalJitCompilerOption(rt.cx(), JSJitCompilerOption::JSJITCOMPILER_WASM_JIT_OPTIMIZING, ion as u32);
    }
    for p in &f[tu.min(f.len())..] {
        print!("{} ", p.file_stem().unwrap().to_str().unwrap());
        std::io::stdout().flush().unwrap();
        let src = format!("const B={:?};{}", std::fs::read(p).unwrap(), JS);
        let o = RealmOptions::default();
        rooted!(&in(rt.cx()) let g = unsafe { JS_NewGlobalObject(rt.cx(), &SIMPLE_GLOBAL_CLASS, ptr::null_mut(), OnNewGlobalHookOption::FireOnNewGlobalHook, &*o) });
        rooted!(&in(rt.cx()) let mut v = UndefinedValue());
        let co = CompileOptionsWrapper::new(rt.cx_no_gc(), c"x".to_owned(), 1);
        match evaluate_script(rt.cx(), g.handle(), &src, v.handle_mut(), co) {
            Ok(_) => println!("{}", unsafe { mozjs::conversions::jsstr_to_string(rt.cx(), NonNull::new(v.get().to_string()).unwrap()) }),
            Err(_) => println!("LOI js"),
        }
    }
}
