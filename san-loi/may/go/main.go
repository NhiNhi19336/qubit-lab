// may-go <interp|compiler> <thư mục> [từ tệp thứ]: wazero, in như may/chay.js
package main

import (
	"context"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"strconv"
	"strings"

	"github.com/tetratelabs/wazero"
)

func main() {
	ctx := context.Background()
	fs, _ := filepath.Glob(os.Args[2] + "/*.wasm")
	sort.Strings(fs)
	skip := 0
	if len(os.Args) > 3 {
		skip, _ = strconv.Atoi(os.Args[3])
	}
	for _, f := range fs[skip:] {
		fmt.Print(strings.TrimSuffix(filepath.Base(f), ".wasm"))
		c := wazero.NewRuntimeConfigInterpreter()
		if os.Args[1] == "compiler" {
			c = wazero.NewRuntimeConfigCompiler()
		}
		r := wazero.NewRuntimeWithConfig(ctx, c)
		b, _ := os.ReadFile(f)
		m, err := r.InstantiateWithConfig(ctx, b, wazero.NewModuleConfig().WithStartFunctions())
		if err != nil {
			fmt.Println(" LOI", strings.ReplaceAll(err.Error(), "\n", " "))
			r.Close(ctx)
			continue
		}
		for _, n := range []string{"k0", "k1", "k2", "k3", "k4", "k5", "k6", "k7", "m"} {
			fn := m.ExportedFunction(n)
			if fn == nil {
				fmt.Print(" -")
				continue
			}
			v, err := fn.Call(ctx)
			if err != nil {
				fmt.Print(" T")
			} else {
				fmt.Printf(" %x", v[0])
			}
		}
		fmt.Println()
		r.Close(ctx)
	}
}
