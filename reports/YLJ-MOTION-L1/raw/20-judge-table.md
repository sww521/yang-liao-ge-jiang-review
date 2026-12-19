# 20 T队列60轮逐轮判定表（l1-judge复算）

| cellId | arch | verdict | displacement | samples | frameMaps | collisions | timing | startOffset | reasons |
|---|---|---|---|---|---|---|---|---|---|
| L1-M7-001-probe-base | A | FAIL | 0 | 360 | 355 | 3 | PASS | 0 | expected move, displacement 0.000 < 0.1 |
| L1-M7-001-probe-base | A | FAIL | 0.0837229166700255 | 360 | 355 | 4 | UNVERIFIED | -0.001742226304486394 | expected move, displacement 0.084 < 0.1 |
| L1-M7-001-probe-base | A | FAIL | 0.08374682561087078 | 360 | 355 | 4 | UNVERIFIED | -0.001742226304486394 | expected move, displacement 0.084 < 0.1 |
| L1-M7-001-probe-base | B | FAIL | 2.3502132934057816 | 360 | 354 | 3 | PASS | -0.001742226304486394 | displacement 2.350 >= 0.1; M7 platformTravel=4.00 relX -0.00->-1.40 platformContact=true; M7 relative drift >1.0 |
| L1-M7-001-probe-base | B | FAIL | 2.3502132934057816 | 360 | 355 | 2 | PASS | -0.001742226304486394 | displacement 2.350 >= 0.1; M7 platformTravel=4.00 relX -0.00->-1.40 platformContact=false; M7 relative drift >1.0 |
| L1-M7-001-probe-base | B | FAIL | 2.3502132934057816 | 360 | 356 | 2 | PASS | -0.001742226304486394 | displacement 2.350 >= 0.1; M7 platformTravel=4.00 relX -0.00->-1.40 platformContact=false; M7 relative drift >1.0 |
| L1-M7-001-probe-free | A | UNVERIFIED | 3.7463222567457715 | 360 | 355 | 1 | PASS | -0.001742226304486394 | displacement 3.746 >= 0.1; M7 platformTravel=4.00 relX -0.00->-0.00 platformContact=false; M7 platform moved but no Platform enter contact (carry UNVERIFIED) |
| L1-M7-001-probe-free | A | UNVERIFIED | 3.746322256862187 | 360 | 355 | 0 | PASS | -0.0017422264209017158 | displacement 3.746 >= 0.1; M7 platformTravel=4.00 relX -0.00->-0.00 platformContact=false; M7 platform moved but no Platform enter contact (carry UNVERIFIED) |
| L1-M7-001-probe-free | A | UNVERIFIED | 3.746322256862187 | 360 | 356 | 0 | PASS | -0.0017422264209017158 | displacement 3.746 >= 0.1; M7 platformTravel=4.00 relX -0.00->-0.00 platformContact=false; M7 platform moved but no Platform enter contact (carry UNVERIFIED) |
| L1-M7-001-probe-free | B | UNVERIFIED | 3.746322256862187 | 360 | 355 | 0 | PASS | -0.0017422264209017158 | displacement 3.746 >= 0.1; M7 platformTravel=4.00 relX -0.00->-0.00 platformContact=false; M7 platform moved but no Platform enter contact (carry UNVERIFIED) |
| L1-M7-001-probe-free | B | UNVERIFIED | 3.746322256862187 | 360 | 355 | 0 | PASS | -0.0017422264209017158 | displacement 3.746 >= 0.1; M7 platformTravel=4.00 relX -0.00->-0.00 platformContact=false; M7 platform moved but no Platform enter contact (carry UNVERIFIED) |
| L1-M7-001-probe-free | B | UNVERIFIED | 3.746322256862187 | 360 | 356 | 0 | PASS | -0.0017422264209017158 | displacement 3.746 >= 0.1; M7 platformTravel=4.00 relX -0.00->-0.00 platformContact=false; M7 platform moved but no Platform enter contact (carry UNVERIFIED) |
| L1-M7-001-probe-velonly | A | FAIL | 1.922757521489809e-06 | 360 | 354 | 0 | PASS | -0.0017422264209017158 | expected move, displacement 0.000 < 0.1 |
| L1-M7-001-probe-velonly | A | FAIL | 4.6406124833931967e-23 | 360 | 356 | 0 | PASS | 7.822117140334066e-20 | expected move, displacement 0.000 < 0.1 |
| L1-M7-001-probe-velonly | A | FAIL | 3.911335200948676e-32 | 360 | 355 | 0 | PASS | 5.384953256851369e-31 | expected move, displacement 0.000 < 0.1 |
| L1-M7-001-probe-velonly | B | FAIL | 5.9555184733804726e-43 | 360 | 354 | 0 | PASS | 3.9180305062521885e-42 | expected move, displacement 0.000 < 0.1 |
| L1-M7-001-probe-velonly | B | FAIL | 0 | 360 | 354 | 0 | PASS | 0 | expected move, displacement 0.000 < 0.1 |
| L1-M7-001-probe-velonly | B | FAIL | 0 | 360 | 356 | 0 | PASS | 0 | expected move, displacement 0.000 < 0.1 |
| L1-M7-001-probe-posonly | A | FAIL | 0.0889887586236069 | 360 | 355 | 2 | UNVERIFIED | 0 | expected move, displacement 0.089 < 0.1 |
| L1-M7-001-probe-posonly | A | FAIL | 0.0824379671885789 | 360 | 356 | 4 | UNVERIFIED | -0.001742226304486394 | expected move, displacement 0.082 < 0.1 |
| L1-M7-001-probe-posonly | A | FAIL | 0.08367420477400075 | 360 | 357 | 4 | UNVERIFIED | -0.001742226304486394 | expected move, displacement 0.084 < 0.1 |
| L1-M7-001-probe-posonly | B | FAIL | 2.3502132934057816 | 360 | 354 | 3 | PASS | -0.001742226304486394 | displacement 2.350 >= 0.1; M7 platformTravel=4.00 relX -0.00->-1.40 platformContact=true; M7 relative drift >1.0 |
| L1-M7-001-probe-posonly | B | FAIL | 2.3502132934057816 | 360 | 354 | 2 | PASS | -0.001742226304486394 | displacement 2.350 >= 0.1; M7 platformTravel=4.00 relX -0.00->-1.40 platformContact=false; M7 relative drift >1.0 |
| L1-M7-001-probe-posonly | B | FAIL | 2.3502132934057816 | 360 | 355 | 2 | PASS | -0.001742226304486394 | displacement 2.350 >= 0.1; M7 platformTravel=4.00 relX -0.00->-1.40 platformContact=false; M7 relative drift >1.0 |
| L1-M7-001-probe-syncfirst | A | FAIL | 0.08560088021281603 | 360 | 355 | 3 | UNVERIFIED | -0.001742226304486394 | expected move, displacement 0.086 < 0.1 |
| L1-M7-001-probe-syncfirst | A | FAIL | 0.08282103133445937 | 360 | 356 | 4 | UNVERIFIED | -0.001742226304486394 | expected move, displacement 0.083 < 0.1 |
| L1-M7-001-probe-syncfirst | A | FAIL | 0.08533296478519432 | 360 | 355 | 4 | UNVERIFIED | -0.001742226304486394 | expected move, displacement 0.085 < 0.1 |
| L1-M7-001-probe-syncfirst | B | FAIL | 2.3502132934057816 | 360 | 354 | 3 | PASS | -0.001742226304486394 | displacement 2.350 >= 0.1; M7 platformTravel=4.00 relX -0.00->-1.40 platformContact=true; M7 relative drift >1.0 |
| L1-M7-001-probe-syncfirst | B | FAIL | 2.3502132934057816 | 360 | 356 | 2 | PASS | -0.001742226304486394 | displacement 2.350 >= 0.1; M7 platformTravel=4.00 relX -0.00->-1.40 platformContact=false; M7 relative drift >1.0 |
| L1-M7-001-probe-syncfirst | B | FAIL | 2.3502132934057816 | 360 | 356 | 2 | PASS | -0.001742226304486394 | displacement 2.350 >= 0.1; M7 platformTravel=4.00 relX -0.00->-1.40 platformContact=false; M7 relative drift >1.0 |
| L1-M7-001-probe-vel2x | A | FAIL | 0.0846873198172867 | 360 | 356 | 3 | UNVERIFIED | -0.001742226304486394 | expected move, displacement 0.085 < 0.1 |
| L1-M7-001-probe-vel2x | A | FAIL | 0.08175705118977666 | 360 | 356 | 4 | UNVERIFIED | -0.001742226304486394 | expected move, displacement 0.082 < 0.1 |
| L1-M7-001-probe-vel2x | A | FAIL | 0.08533042413381871 | 360 | 355 | 4 | UNVERIFIED | -0.001742226304486394 | expected move, displacement 0.085 < 0.1 |
| L1-M7-001-probe-vel2x | B | FAIL | 2.3502132934057816 | 360 | 356 | 3 | PASS | -0.001742226304486394 | displacement 2.350 >= 0.1; M7 platformTravel=4.00 relX -0.00->-1.40 platformContact=true; M7 relative drift >1.0 |
| L1-M7-001-probe-vel2x | B | FAIL | 2.3502132934057816 | 360 | 355 | 2 | PASS | -0.001742226304486394 | displacement 2.350 >= 0.1; M7 platformTravel=4.00 relX -0.00->-1.40 platformContact=false; M7 relative drift >1.0 |
| L1-M7-001-probe-vel2x | B | FAIL | 2.3502132934057816 | 360 | 354 | 2 | PASS | -0.001742226304486394 | displacement 2.350 >= 0.1; M7 platformTravel=4.00 relX -0.00->-1.40 platformContact=false; M7 relative drift >1.0 |
| L1-P8-001-setup | B | PASS | 8.277839899063146 | 180 | 178 | 3 | PASS | 0.006666660308837891 | displacement 8.278 >= 0.1 |
| L1-P8-001-diag-baseline | B | PASS | 8.277839899063146 | 180 | 178 | 2 | PASS | 0.006666660308837891 | displacement 8.278 >= 0.1 |
| L1-P8-001-setup | B | PASS | 8.277839899063146 | 180 | 178 | 2 | PASS | 0.006666660308837891 | displacement 8.278 >= 0.1 |
| L1-P8-001-diag-baseline | B | PASS | 8.277839899063146 | 180 | 178 | 2 | PASS | 0.006666660308837891 | displacement 8.278 >= 0.1 |
| L1-P8-001-setup | B | PASS | 8.277839899063146 | 180 | 178 | 2 | PASS | 0.006666660308837891 | displacement 8.278 >= 0.1 |
| L1-P8-001-diag-baseline | B | PASS | 8.277839899063146 | 180 | 178 | 2 | PASS | 0.006666660308837891 | displacement 8.278 >= 0.1 |
| L1-P8-001-setup | B | PASS | 8.277839899063146 | 180 | 178 | 2 | PASS | 0.006666660308837891 | displacement 8.278 >= 0.1 |
| L1-P8-001-diag-no-wake | B | PASS | 8.2790162563324 | 180 | 178 | 0 | PASS | 8.289430856704712 | displacement 8.279 >= 0.1 |
| L1-P8-001-setup | B | PASS | 8.277839899063146 | 180 | 178 | 2 | PASS | 0.006666660308837891 | displacement 8.278 >= 0.1 |
| L1-P8-001-diag-no-wake | B | PASS | 8.277839899063146 | 180 | 178 | 2 | PASS | 0.006666660308837891 | displacement 8.278 >= 0.1 |
| L1-P8-001-setup | B | PASS | 8.277839899063146 | 180 | 179 | 2 | PASS | 0.006666660308837891 | displacement 8.278 >= 0.1 |
| L1-P8-001-diag-no-wake | B | PASS | 8.277839899063146 | 180 | 178 | 2 | PASS | 0.006666660308837891 | displacement 8.278 >= 0.1 |
| L1-P8-001-setup | B | PASS | 8.277839899063146 | 180 | 178 | 2 | PASS | 0.006666660308837891 | displacement 8.278 >= 0.1 |
| L1-P8-001-diag-no-vel-zero | B | PASS | 8.661579370498714 | 180 | 178 | 2 | PASS | 0.05013751983642578 | displacement 8.662 >= 0.1 |
| L1-P8-001-setup | B | PASS | 8.277839899063146 | 180 | 177 | 2 | PASS | 0.006666660308837891 | displacement 8.278 >= 0.1 |
| L1-P8-001-diag-no-vel-zero | B | PASS | 8.661579370498714 | 180 | 176 | 2 | PASS | 0.05013751983642578 | displacement 8.662 >= 0.1 |
| L1-P8-001-setup | B | PASS | 8.277839899063146 | 180 | 178 | 2 | PASS | 0.006666660308837891 | displacement 8.278 >= 0.1 |
| L1-P8-001-diag-no-vel-zero | B | PASS | 8.661579370498714 | 180 | 178 | 2 | PASS | 0.05013751983642578 | displacement 8.662 >= 0.1 |
| L1-P8-001-setup | B | PASS | 8.277839899063146 | 180 | 178 | 2 | PASS | 0.006666660308837891 | displacement 8.278 >= 0.1 |
| L1-P8-001-diag-no-pos-set | B | PASS | 8.2790162563324 | 180 | 177 | 0 | PASS | 8.289430856704712 | displacement 8.279 >= 0.1 |
| L1-P8-001-setup | B | PASS | 8.277839899063146 | 180 | 178 | 2 | PASS | 0.006666660308837891 | displacement 8.278 >= 0.1 |
| L1-P8-001-diag-no-pos-set | B | PASS | 8.2790162563324 | 180 | 178 | 0 | PASS | 8.289430856704712 | displacement 8.279 >= 0.1 |
| L1-P8-001-setup | B | PASS | 8.277839899063146 | 180 | 178 | 2 | PASS | 0.006666660308837891 | displacement 8.278 >= 0.1 |
| L1-P8-001-diag-no-pos-set | B | PASS | 8.2790162563324 | 180 | 177 | 0 | PASS | 8.289430856704712 | displacement 8.279 >= 0.1 |
