(module
  (func (export "f") (param i32 i32) (result i32)
    (if (result i32) (i32.lt_u (i32.const 0) (i32.and (local.get 0) (local.get 1)))
      (then (i32.const 1))
      (else (i32.const 2)))))
