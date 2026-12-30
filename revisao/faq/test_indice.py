"""Testes locais da camada documental. Requer os dois PDFs e saves externos."""
import json
from pathlib import Path
import subprocess
import sys
import unittest

from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[2]


class Indice(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.b = json.loads((ROOT / 'private/revisao/ahb-i18n.json').read_text(encoding='utf8'))

    def card(self, k):
        return self.b['cartas'][f'ahb3.pt11.{k}']

    def test_reproduzivel(self):
        subprocess.run([sys.executable, 'tools/preparar_bilingue.py', '--verificar'],
                       check=True, cwd=ROOT)

    def test_fontes(self):
        for lang, f in self.b['fontes'].items():
            pages = PdfReader(ROOT / f['arquivo']).pages
            self.assertEqual(len(pages), f['paginas'])
            self.assertIn({'en': '9/18/20', 'pt-BR': '12/03/19'}[lang], pages[0].extract_text())
            for r in self.b['regras'].values():
                ref = r['referencias'].get(lang)
                if ref and ref['secao'][0].isdigit():
                    numero = ref['secao'].split('–')[0].split()[0]
                    self.assertIn(numero, pages[ref['pagina']-1].extract_text())

    def test_referencias(self):
        r = self.b['regras']
        self.assertEqual(sum(x['somente_faq_en'] for x in r.values()), 17)
        self.assertEqual(r['trait.search']['referencias'].keys(), {'en'})
        self.assertEqual(r['event.burst']['referencias']['pt-BR']['secao'], '450.9')
        self.assertEqual(r['event.burst']['referencias']['en']['secao'], '430.9')
        self.assertNotEqual(self.b['termos']['effect.add_dice'], self.b['termos']['effect.modify_die'])

    def test_cruzamento(self):
        lotes = self.b['lotes']
        self.assertEqual(len(lotes), 64)
        self.assertEqual([k for k,v in lotes.items() if v['citava_faq_en']], ['01','07','08','31'])
        for i, k in [('31','asset.scope'), ('43','engage.symmetric'), ('54','diana.dice')]:
            self.assertIn(k, lotes[i]['regras'])

    def test_versoes(self):
        for a,b in [(590904,993500),(712800,993600),(706400,993700)]:
            self.assertEqual(self.card(a)['pt13'], b)
        self.assertEqual(self.card(565013)['rotulos']['en'], 'Lucky Cigarette Case')
        self.assertEqual({x['id'] for x in self.card(971500)['observacoes_en20']}, {50907})
        self.assertNotIn('ahb3.pt11.993000', self.b['cartas'])
        self.assertNotIn('ahb3.pt11.992600', self.b['cartas'])

    def test_almas_conciliadas(self):
        cartas = self.b['cartas'].values()
        self.assertEqual({c['pt11'] for c in cartas if c['situacao']=='face_conferida'},
                         {560800,560900,569600,569700,992100,992200})
        for c in cartas:
            if c['situacao'] == 'candidato':
                self.assertIsNone(c['rotulos']['en'])
            self.assertEqual(c['copias_pt13'], c['copias_por_origem_en20'])
            if c['situacao'] != 'face_conferida':
                self.assertEqual(c['copias_pt13'], c['copias_mapeadas_en20'])

    def test_almas_por_baralho(self):
        esperado = {
            8: [(560800,66300), (569700,66300)],
            9: [(560900,66400), (569600,66400)],
            10: [(992200,560900), (992200,569600)],
            11: [(992100,560800), (992100,569700)],
        }
        for numero, pares in esperado.items():
            for origem, (pt, en) in zip(('caixa','vizinhancas'), pares):
                carta = self.card(pt)
                self.assertEqual(carta['rotulos']['en'], 'Lost Souls')
                imp = carta['identidade_impressa']
                self.assertEqual(imp['face'], f'ahb3.lost_souls.{numero}')
                self.assertEqual([o['en20'] for o in imp['ocorrencias'] if o['origem']==origem], [en])

    def test_almas_mapa_original_preservado(self):
        for alias, principal in [(569700,560800),(569600,560900)]:
            c = self.card(alias)
            self.assertEqual(c['copias_mapeadas_en20'], 0)
            self.assertEqual(self.card(principal)['copias_mapeadas_en20'], 2)
            self.assertEqual(c['identidade_impressa']['ocorrencias'][0]['conversao_lua'], principal)
        self.assertTrue(any(o['id'] == 992200 for o in self.card(564900)['observacoes_en20']))

    def test_chave_composta(self):
        destinos = {c['pt13'] for c in self.b['cartas'].values()
                    for x in c['observacoes_en20'] if x['id']==65500 and x['id_ambiguo']}
        self.assertEqual(destinos, {978900,991500})


if __name__ == '__main__':
    unittest.main()
