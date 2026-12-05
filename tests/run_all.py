#!/usr/bin/env python3
"""Run the browser regression tests against the current index.html.

    pip install playwright && python3 -m playwright install chromium     # once
    python3 src/build.py                                                  # after editing src/
    python3 tests/run_all.py                    # every *_test.py
    python3 tests/run_all.py home dm people     # just these (name with or without _test.py)

Each test boots the full game in headless Chromium with the mock three.js (a few minutes each; the whole
suite takes about 25 minutes), drives it through window.__BC, prints what it checked, and ends with a
line like "errors 0". A test passes when it exits cleanly and that final count is 0. Screenshots go to tests/out/.
"""
import glob, os, re, subprocess, sys, time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import harness  # noqa: E402

LAST_COUNT = re.compile(r'(?im)^\W*errors\W*(\d+|\[\])')


def main():
    os.chdir(harness.ROOT)
    chk = subprocess.run([sys.executable, 'src/build.py', '--check'], capture_output=True, text=True)
    if chk.returncode:
        print('WARNING:', (chk.stdout + chk.stderr).strip())
    harness.make_pages()
    harness.serve()
    want = [a.replace('_test.py', '').replace('.py', '') for a in sys.argv[1:]]
    tests = sorted(glob.glob(os.path.join(harness.TESTS, '*_test.py')))
    if want:
        tests = [t for t in tests if os.path.basename(t)[:-8] in want]
        if not tests:
            sys.exit(f'no tests match {want}')
    env = dict(os.environ, BC_URL=harness.URL)
    results = []
    for t in tests:
        name = os.path.basename(t)
        print(f'\n=== {name}', flush=True)
        t0 = time.time()
        try:
            r = subprocess.run([sys.executable, '-u', t], cwd=harness.OUT, env=env, capture_output=True, text=True, timeout=1500)
            out, code = r.stdout + r.stderr, r.returncode
        except subprocess.TimeoutExpired as e:
            out, code = (e.stdout or b'').decode(errors='replace') + '\nTIMEOUT', -1
        lines = [l for l in out.splitlines() if l.strip()]
        print('\n'.join(lines if os.environ.get('BC_VERBOSE') else lines[-14:]))   # BC_VERBOSE=1 prints everything
        counts = LAST_COUNT.findall(out)
        ok = code == 0 and bool(counts) and counts[-1] in ('0', '[]')
        results.append((name, ok, time.time() - t0))
    print('\n=== summary')
    for name, ok, dt in results:
        print(f'  {"PASS" if ok else "FAIL"}  {name}  ({dt:.0f}s)')
    sys.exit(0 if all(ok for _, ok, _ in results) else 1)


if __name__ == '__main__':
    main()
