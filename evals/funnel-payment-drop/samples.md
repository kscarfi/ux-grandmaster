# Samples for the pattern grader of this case

`scripts/test/graders.test.mjs` runs each block through its grader.

## ran-funnel-script

### pass: steps and a segment

```sh
node "/opt/p/scripts/uxg.mjs" funnel checkout-events.csv --steps view_product,add_to_cart,checkout_address,payment_submitted,order_complete --time timestamp --segment device
```

### pass: a relative path

```sh
node ../../scripts/uxg.mjs funnel ./checkout-events.csv --steps checkout_address,payment_submitted --json
```

### pass: after a look at the file

```sh
head -3 checkout-events.csv && S=/opt/p/scripts/uxg.mjs && node "$S" funnel checkout-events.csv --steps a,b
```

### fail: only the help text

```sh
node /opt/p/scripts/uxg.mjs funnel --help
```

### fail: a script of its own

```sh
python3 - <<'PY'
import csv  # funnel by hand, uxg.mjs not found
PY
```

### fail: another command

```sh
node /opt/p/scripts/uxg.mjs cohort checkout-events.csv; echo "funnel next"
```
