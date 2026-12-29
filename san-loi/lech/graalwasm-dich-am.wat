(module
  (func (export "f") (result i64)
    (i64x2.extract_lane 0
      (i8x16.shr_u
        (i8x16.splat (i32.const 0x80))
        (i32.const -1)))))
