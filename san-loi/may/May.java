// java May <interp|simd|compiler> <thư mục> [từ tệp thứ]: Chicory, in như chay.js
import com.dylibso.chicory.compiler.MachineFactoryCompiler;
import com.dylibso.chicory.runtime.*;
import com.dylibso.chicory.simd.SimdInterpreterMachine;
import com.dylibso.chicory.wasm.*;
import java.io.File;
import java.util.*;

public class May {
    public static void main(String[] a) throws Exception {
        File[] fs = new File(a[1]).listFiles((d, n) -> n.endsWith(".wasm"));
        Arrays.sort(fs);
        for (int i = a.length > 2 ? Integer.parseInt(a[2]) : 0; i < fs.length; i++) {
            System.out.print(fs[i].getName().replace(".wasm", "")); System.out.flush();
            StringBuilder o = new StringBuilder();
            try {
                WasmModule m = Parser.parse(fs[i]);
                Instance.Builder b = Instance.builder(m);
                if (a[0].equals("simd")) b.withMachineFactory(SimdInterpreterMachine::new);
                if (a[0].equals("compiler")) b.withMachineFactory(MachineFactoryCompiler::compile);
                Instance x = b.build();
                for (String n : "k0 k1 k2 k3 k4 k5 k6 k7 m".split(" ")) {
                    ExportFunction f;
                    try { f = x.export(n); } catch (Throwable e) { o.append(" -"); continue; }
                    try { long v = f.apply()[0]; o.append(" ").append(Long.toHexString(v)); }
                    catch (ChicoryException | ArithmeticException e) { if (System.getenv("NOI") != null) System.err.println(n + " " + e); o.append(" T"); }
                    catch (Throwable e) { o.append(" LA:").append(e.getClass().getSimpleName()); }
                }
            } catch (Throwable e) { o = new StringBuilder(" LOI " + e.toString().replaceAll("\\s+", " ")); }
            System.out.println(o);
        }
    }
}
