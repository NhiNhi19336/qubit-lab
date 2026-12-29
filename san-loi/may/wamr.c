// may-wamr <thư mục> [từ tệp thứ] : WAMR, in như may/chay.js
#include "wasm_export.h"
#include <dirent.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
static const char *NAMES[] = {"k0","k1","k2","k3","k4","k5","k6","k7","m"};
static int dot(const struct dirent *d) { size_t n = strlen(d->d_name); return n > 5 && !strcmp(d->d_name + n - 5, ".wasm"); }
int main(int c, char **v) {
  struct dirent **l; int n = scandir(v[1], &l, dot, alphasort);
  wasm_runtime_init(); wasm_runtime_set_log_level(0);
  for (int i = c > 2 ? atoi(v[2]) : 0; i < n; i++) {
    char p[4096], e[256] = ""; snprintf(p, sizeof p, "%s/%s", v[1], l[i]->d_name);
    FILE *f = fopen(p, "rb"); fseek(f, 0, SEEK_END); long z = ftell(f); rewind(f); uint8_t *b = malloc(z); if (fread(b, 1, z, f) != (size_t)z) return 2; fclose(f);
    printf("%.*s", (int)strlen(l[i]->d_name) - 5, l[i]->d_name); fflush(stdout);
    wasm_module_t m = wasm_runtime_load(b, z, e, sizeof e);
    wasm_module_inst_t in = m ? wasm_runtime_instantiate(m, 1 << 20, 0, e, sizeof e) : 0;
    wasm_exec_env_t x = in ? wasm_runtime_create_exec_env(in, 1 << 20) : 0;
    if (!x) printf(" LOI %s", e);
    else for (int k = 0; k < 9; k++) {
      uint32_t a[4] = {0}; wasm_function_inst_t fn = wasm_runtime_lookup_function(in, NAMES[k]);
      if (!fn) { printf(" -"); continue; }
      if (wasm_runtime_call_wasm(x, fn, 0, a)) printf(" %llx", (unsigned long long)a[1] << 32 | a[0]);
      else { const char *ex = wasm_runtime_get_exception(in); if (getenv("NOI")) fprintf(stderr, "%s %s\n", NAMES[k], ex); printf(" T"); wasm_runtime_clear_exception(in); }
    }
    puts("");
    if (x) wasm_runtime_destroy_exec_env(x); if (in) wasm_runtime_deinstantiate(in); if (m) wasm_runtime_unload(m); free(b);
  }
}
