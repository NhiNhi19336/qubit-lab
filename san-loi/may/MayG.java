// java MayG <thư mục> [từ tệp thứ]: GraalWasm, in như chay.js
import org.graalvm.polyglot.*;
import org.graalvm.polyglot.io.ByteSequence;
import java.io.File;
import java.nio.file.Files;
import java.util.*;

public class MayG {
    public static void main(String[] a) throws Exception {
        File[] fs = new File(a[0]).listFiles((d, n) -> n.endsWith(".wasm"));
        Arrays.sort(fs);
        try (Engine e = Engine.newBuilder().option("engine.WarnInterpreterOnly", "false").build()) {
            for (int i = a.length > 1 ? Integer.parseInt(a[1]) : 0; i < fs.length; i++) {
                System.out.print(fs[i].getName().replace(".wasm", "")); System.out.flush();
                StringBuilder o = new StringBuilder();
                try (Context c = Context.newBuilder("wasm").engine(e).build()) {
                    Value x = c.eval(Source.newBuilder("wasm", ByteSequence.create(Files.readAllBytes(fs[i].toPath())), "m").cached(false).build()).newInstance().getMember("exports");
                    for (String n : "k0 k1 k2 k3 k4 k5 k6 k7 m".split(" ")) {
                        Value f = x.hasMember(n) ? x.getMember(n) : null;
                        if (f == null || f.isNull()) { o.append(" -"); continue; }
                        try { long v = f.execute().asLong(); o.append(" ").append(Long.toHexString(v)); }
                        catch (PolyglotException t) { if (System.getenv("NOI") != null) System.err.println(n + " " + t); o.append(t.isInternalError() ? " LA:" + t.getMessage().replaceAll("\\s+", "_") : " T"); }
                    }
                } catch (Throwable t) { o = new StringBuilder(" LOI " + t.toString().replaceAll("\\s+", " ")); }
                System.out.println(o);
            }
        }
    }
}
