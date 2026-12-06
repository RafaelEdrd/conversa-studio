"""Smoke test de navegador do Conversa Studio (opcional, nao roda no CI).

Uso:  python scripts/browser_smoke.py [--chrome CAMINHO] [pasta_do_projeto]
Requer: pip install playwright  e um Chrome/Chromium instalado.
Sobe um servidor local temporario, exercita simulador, busca e painel e sai
com codigo 1 se algum teste falhar.
"""
import argparse
import functools
import http.server
import json
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve(root):
    handler = functools.partial(Quiet, directory=str(root))
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server


def run(root, chrome):
    server = serve(root)
    base = f'http://127.0.0.1:{server.server_address[1]}'
    results, errors = {}, []

    def check(name, ok, detail=''):
        results[name] = (bool(ok), detail)

    with sync_playwright() as p:
        kwargs = {'args': ['--no-sandbox']}
        if chrome:
            kwargs['executable_path'] = chrome
        browser = p.chromium.launch(**kwargs)
        page = browser.new_page()
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text)
                if m.type == 'error' and 'Failed to load resource' not in m.text else None)

        # --- simulador -------------------------------------------------
        page.goto(base + '/index.html')
        page.wait_for_selector('#choices button')
        check('tres cenarios disponiveis', page.locator('.scenario-btn').count() == 3)
        check('comercial comeca com 3 opcoes', page.locator('#choices button').count() == 3)

        first = page.locator('#transcript .bubble').first.element_handle()
        page.locator('#choices button').first.click()
        page.wait_for_function('document.querySelectorAll("#transcript .bubble").length === 3')
        check('historico preservado ao responder (nao re-anuncia no leitor de tela)',
              first.evaluate('el => el.isConnected'))

        steps = 0
        while page.locator('#choices button').count() and steps < 20:
            page.locator('#choices button').first.click()
            steps += 1
        check('comercial termina em estado final', page.locator('#choices button').count() == 0
              and 'Encerrada' in page.locator('#step').inner_text())
        check('campos identificados aparecem no estado', page.locator('#state .state-item').count() >= 5)

        # servico + recall por clique
        page.locator('.scenario-btn[data-flow="servicos"]').click()
        page.wait_for_selector('#choices button.priority')
        page.locator('#choices button', has_text='Revisão preventiva').click()
        check('recall segue disponivel no meio da jornada',
              page.locator('#choices button.priority').count() == 1)
        page.locator('#choices button.priority').click()
        check('recall interrompe e pede humano',
              'atendimento humano' in page.locator('#transcript .bubble').last.inner_text())
        check('apos recall nao ha mais opcoes', page.locator('#choices button').count() == 0)

        # recall digitado
        page.locator('#reset').click()
        page.locator('#chat-input').fill('quero falar de um RECALL')
        page.locator('#text-form button[type=submit]').click()
        check('recall digitado tambem interrompe',
              'atendimento humano' in page.locator('#transcript .bubble').last.inner_text())

        # texto livre fora da regra
        page.locator('#reset').click()
        page.locator('#chat-input').fill('oi tudo bem')
        page.locator('#text-form button[type=submit]').click()
        check('texto livre e recusado sem avancar',
              'apenas escolhas' in page.locator('#transcript .bubble').last.inner_text())

        # busca
        page.locator('#kb-query').fill('acesso')
        page.locator('#kb-form button').click()
        check('busca "acesso" acha artigo com fonte',
              page.locator('#kb-results .kb-card').count() >= 1
              and 'Fonte:' in page.locator('#kb-results').inner_text())
        page.locator('#kb-query').fill('zzzzzz')
        page.locator('#kb-form button').click()
        check('busca sem resultado nao inventa resposta',
              'Nenhum artigo' in page.locator('#kb-results').inner_text())

        # --- painel de gestao --------------------------------------------
        page.goto(base + '/studio.html')
        page.wait_for_selector('#graph .graph-node')
        check('painel lista os nos do fluxo', page.locator('#graph .graph-node').count() >= 6)
        page.locator('#check-flow').click()
        check('validacao do grafo aceita fluxo original',
              'Grafo válido' in page.locator('#studio-status').inner_text())

        browser.close()
    server.shutdown()

    check('sem erros de JavaScript no console', not errors, '; '.join(errors)[:300])
    failed = [n for n, (ok, _) in results.items() if not ok]
    for name, (ok, detail) in results.items():
        print(('PASS ' if ok else 'FAIL ') + name + (f'  [{detail}]' if detail and not ok else ''))
    print(json.dumps({'total': len(results), 'failed': len(failed)}))
    return 1 if failed else 0


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('root', nargs='?', default='.')
    ap.add_argument('--chrome', default=None)
    a = ap.parse_args()
    sys.exit(run(Path(a.root).resolve(), a.chrome))
