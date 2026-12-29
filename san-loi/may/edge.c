// may-edge <thư mục> [từ tệp thứ] : WasmEdge (diễn giải), in như may/chay.js
#include <wasmedge/wasmedge.h>
#include <dirent.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
static const char *NAMES[] = {"k0","k1","k2","k3","k4","k5","k6","k7","m"};
static int dot(const struct dirent *d) { size_t n = strlen(d->d_name); return n > 5 && !strcmp(d->d_name + n - 5, ".wasm"); }
int main(int c, char **v) {
  struct dirent **l; int n = scandir(v[1], &l, dot, alphasort); WasmEdge_LogOff();
  for (int i = c > 2 ? atoi(v[2]) : 0; i < n; i++) {
    char p[4096]; snprintf(p, sizeof p, "%s/%s", v[1], l[i]->d_name);
    printf("%.*s", (int)strlen(l[i]->d_name) - 5, l[i]->d_name); fflush(stdout);
    WasmEdge_VMContext *vm = WasmEdge_VMCreate(NULL, NULL); WasmEdge_Result r = WasmEdge_VMLoadWasmFromFile(vm, p);
    if (WasmEdge_ResultOK(r)) r = WasmEdge_VMValidate(vm); if (WasmEdge_ResultOK(r)) r = WasmEdge_VMInstantiate(vm);
    if (!WasmEdge_ResultOK(r)) printf(" LOI %s", WasmEdge_ResultGetMessage(r));
    else for (int k = 0; k < 9; k++) {
      WasmEdge_String s = WasmEdge_StringCreateByCString(NAMES[k]); WasmEdge_Value o[1];
      if (!WasmEdge_VMGetFunctionType(vm, s)) printf(" -");
      else if (WasmEdge_ResultOK(WasmEdge_VMExecute(vm, s, NULL, 0, o, 1))) printf(" %llx", (unsigned long long)WasmEdge_ValueGetI64(o[0])); else printf(" T");
      WasmEdge_StringDelete(s);
    }
    puts(""); WasmEdge_VMDelete(vm);
  }
}
