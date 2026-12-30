"""Testes de geração da projeção de acervo (contrato 0.1.0).

Valida a classificação estruturada de cláusulas de teste, separação dos quatro
ajustes inteiros e quatro simbólicos de face, exclusão de dados extras posteriores
e ações de suporte da previsão de preparo, grupos de alternativas na mesma cópia,
invariância diante de troca de idioma/texto de aviso e diagnóstico explícito de
operações de teste não classificadas.
"""
import copy
import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LIB = ROOT / 'private/biblioteca'
sys.path.insert(0, str(ROOT / 'tools'))

import habilidades_spec
import orquestrador_spec


def _load_sources():
    book = json.loads((LIB / 'biblioteca.json').read_text(encoding='utf8'))
    abilities = habilidades_spec.export_abilities_bundle(book['cards'])
    codex = json.loads((LIB / 'codice.json').read_text(encoding='utf8'))
    world = json.loads((LIB / 'mundo.json').read_text(encoding='utf8'))
    return book, abilities, codex, world


class TestGeracaoProjecaoAcervo(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.book, cls.abilities, cls.codex, cls.world = _load_sources()
        cls.bundle = orquestrador_spec.export_orchestrator_bundle(
            cls.book['cards'],
            cls.book['scenarios'],
            cls.book['areas'],
            abilities=cls.abilities,
            codex=cls.codex,
            world=cls.world,
        )

    def _clauses(self, tts):
        return self.bundle['cartas_ativaveis'][str(tts)]['clausulas_teste']

    def _bonuses(self, tts):
        return self.bundle['cartas_ativaveis'][str(tts)]['modificadores']['bonus_dados']

    def test_versao_e_resumo(self):
        self.assertEqual(self.bundle['projecao_acervo_versao'], 1)
        self.assertEqual(self.bundle['resumo']['projecao_acervo_versao'], 1)
        self.assertEqual(self.bundle['projecao_manipulacao_versao'], 1)
        self.assertEqual(self.bundle['resumo']['projecao_manipulacao_versao'], 1)
        self.assertGreater(self.bundle['resumo']['total_clausulas_teste'], 100)

    def test_quatro_ajustes_inteiros_e_quatro_simbolicos_fora_de_bonus_dados(self):
        inteiros = {
            565013: ('565013:somar_um_dado', 'ajuste_face', 0),
            565026: ('565026:somar_um_derringer', 'ajuste_face', 1),
            702000: ('702000:somar_um_gemeas', 'ajuste_face', 2),
            708900: ('708900:substituir_rerrolagem', 'substituicao_rerrolagem', 0),
        }
        simbolicos = {
            704000: ('704000:somar_um_analise', 'ajuste_face', 'todos'),
            708100: ('708100:bonus_pos_rerrolagem', 'ajuste_face', 'dados_rerrolados'),
            708500: ('708500:somar_por_perdicao', 'ajuste_face', 'igual_perdicao_espaco'),
            709200: ('709200:lute_pela_verdade', 'ajuste_face', 'ate_pistas_vizinhanca'),
        }

        all_bonus_ids = {
            b['id']
            for info in self.bundle['cartas_ativaveis'].values()
            for b in info['modificadores']['bonus_dados']
        }
        for tts, (hid, papel, maos) in inteiros.items():
            self.assertNotIn(hid, all_bonus_ids, f'{hid} não deve entrar em bonus_dados')
            cl = next(c for c in self._clauses(tts) if c['id'] == hid)
            self.assertEqual(cl['papel'], papel)
            self.assertEqual(cl['efeito_tipo'], 'somar_dado')
            self.assertEqual(cl['maos'], maos)
            self.assertEqual(cl['quantidade'], 1)
            self.assertEqual(cl['quantidade_tipo'], 'inteiro')

        for tts, (hid, papel, sim) in simbolicos.items():
            self.assertNotIn(hid, all_bonus_ids, f'{hid} não deve entrar em bonus_dados')
            cl = next(c for c in self._clauses(tts) if c['id'] == hid)
            self.assertEqual(cl['papel'], papel)
            self.assertEqual(cl['efeito_tipo'], 'somar_dado')
            self.assertEqual(cl['quantidade_simbolica'], sim)
            self.assertEqual(cl['quantidade_tipo'], 'simbolico')

        # Nenhuma entrada de bonus_dados pode vir de somar_dado
        for b in (
            x for info in self.bundle['cartas_ativaveis'].values()
            for x in info['modificadores']['bonus_dados']
        ):
            hab = self.abilities['habilidades'][b['id']]
            tipos = {e['tipo'] for e in hab['efeitos']}
            self.assertNotIn('somar_dado', tipos, b['id'])

    def test_riscos_adjacentes_classificados_corretamente(self):
        # 90700 e 711200 são dados extras posteriores, não preparação
        for tts, hid in [(90700, '90700:dado_extra_nove_paus'), (711200, '711200:talentosa_demais')]:
            self.assertEqual(self._bonuses(tts), [])
            cl = next(c for c in self._clauses(tts) if c['id'] == hid)
            self.assertEqual(cl['papel'], 'dado_extra_posterior')

        # 51500 exige ação prévia (suporte_acao), não entra em bonus_dados
        self.assertEqual(self._bonuses(51500), [])
        cl515 = next(c for c in self._clauses(51500) if c['id'] == '51500:estudar_enciclopedia')
        self.assertEqual(cl515['papel'], 'suporte_acao')

        # 703100 é preparação condicional em Conhecimento e Observação
        cl7031 = next(c for c in self._clauses(703100) if c['id'] == '703100:dado_extra_limite')
        self.assertEqual(cl7031['papel'], 'preparacao')
        self.assertEqual(cl7031['proficiencias'], ['Conhecimento', 'Observação'])
        self.assertEqual(cl7031['prerequisitos'].get('no_limite_concentracao'), True)

        # 701200 e 709300 têm grupos de alternativas mutuamente exclusivas
        cl7012 = [c for c in self._clauses(701200) if c['papel'] == 'preparacao']
        self.assertEqual(len(cl7012), 2)
        self.assertEqual(cl7012[0]['grupo_alternativa'], '701200:atacar:mao_livre')
        self.assertEqual(cl7012[1]['grupo_alternativa'], '701200:atacar:mao_livre')

        cl7093 = [c for c in self._clauses(709300) if c['papel'] == 'preparacao']
        self.assertEqual(len(cl7093), 2)
        self.assertEqual(cl7093[0]['grupo_alternativa'], '709300:atacar:monstro_espolio')
        self.assertEqual(cl7093[1]['grupo_alternativa'], '709300:atacar:monstro_espolio')

        # 565000 e 702000 preservam ambas as cláusulas (preparação + pontuação/ajuste) com 2 mãos
        c565 = {c['id']: c for c in self._clauses(565000)}
        self.assertEqual(c565['565000:tiro_espingarda']['papel'], 'preparacao')
        self.assertEqual(c565['565000:tiro_espingarda']['maos'], 2)
        self.assertEqual(c565['565000:seis_duplo_espingarda']['papel'], 'pontuacao')
        self.assertEqual(c565['565000:seis_duplo_espingarda']['maos'], 2)

        c702 = {c['id']: c for c in self._clauses(702000)}
        self.assertEqual(c702['702000:ataque_gemeas']['papel'], 'preparacao')
        self.assertEqual(c702['702000:ataque_gemeas']['proficiencias'], ['Força'])
        self.assertEqual(c702['702000:somar_um_gemeas']['papel'], 'ajuste_face')
        self.assertEqual(c702['702000:somar_um_gemeas']['maos'], 2)

    def test_invariancia_diante_de_troca_de_idioma_e_texto_de_aviso(self):
        mutated = copy.deepcopy(self.abilities)
        for hid, hab in mutated['habilidades'].items():
            # Texto adversário em inglês e PT com padrão +9 Força / +7 dados
            hab['aviso'] = f'EN translated text +9 [Força] +7 dados for {hid}'
            hab['nome_habilidade'] = f'Translated {hid}'
            hab['nome_carta'] = f'Card {hab["tts"]}'

        mutated_bundle = orquestrador_spec.export_orchestrator_bundle(
            self.book['cards'],
            self.book['scenarios'],
            self.book['areas'],
            abilities=mutated,
            codex=self.codex,
            world=self.world,
        )
        for tts, info in self.bundle['cartas_ativaveis'].items():
            other = mutated_bundle['cartas_ativaveis'][tts]
            self.assertEqual(info['clausulas_teste'], other['clausulas_teste'], tts)
            self.assertEqual(info['modificadores']['bonus_dados'], other['modificadores']['bonus_dados'], tts)

    def test_diagnostico_explicito_para_operacao_nao_classificada(self):
        broken = copy.deepcopy(self.abilities)
        broken['habilidades']['565013:somar_um_dado']['efeitos'] = [{'tipo': 'efeito_inedito_teste'}]
        with self.assertRaises(ValueError) as ctx:
            orquestrador_spec.export_orchestrator_bundle(
                self.book['cards'],
                self.book['scenarios'],
                self.book['areas'],
                abilities=broken,
                codex=self.codex,
                world=self.world,
            )
        self.assertIn('não classificada', str(ctx.exception))

    def test_janelas_e_politicas_f07_f13(self):
        # 704000 (Tudo Faz Sentido) não expõe ajuste executável antes da rolagem em ao_analisar
        h7040 = self.abilities['habilidades']['704000:somar_um_analise']
        self.assertEqual(h7040['janelas'], ['apos_rolar_dados', 'ao_falhar_teste'])
        self.assertNotIn('ao_analisar', h7040['janelas'])

        # 708500 (Conhecimento Obscuro) usa igual_perdicao_espaco; 703500 (Manual de Astronomia) preserva ate_perdicao_espaco
        h7085 = self.abilities['habilidades']['708500:somar_por_perdicao']
        self.assertEqual(h7085['efeitos'][0]['quantidade'], 'igual_perdicao_espaco')
        h7035 = self.abilities['habilidades']['703500:rerrolar_por_perdicao']
        self.assertEqual(h7035['efeitos'][0]['quantidade'], 'ate_perdicao_espaco')

        # Barramento de eventos separa proposta de rerrolagem (ao_rerrolar_dado) de reação posterior (apos_rerrolar_dado)
        # e separa manipulação na falha provisória (ao_falhar_teste) de confirmação (apos_falhar_teste)
        ev_cfg = self.bundle['eventos_janelas']
        self.assertEqual(ev_cfg['eventos']['rerrolar_dado'], ['ao_rerrolar_dado'])
        self.assertEqual(ev_cfg['eventos']['apos_rerrolar_dado'], ['apos_rerrolar_dado'])
        self.assertNotIn('apos_rerrolar_dado', ev_cfg['aliases'])
        self.assertEqual(ev_cfg['eventos']['ao_falhar_teste'], ['ao_falhar_teste'])
        self.assertEqual(ev_cfg['eventos']['apos_falhar_teste'], ['apos_falhar_teste'])
        self.assertNotIn('ao_falhar_teste', ev_cfg['aliases'])
        self.assertNotIn('apos_falhar_teste', ev_cfg['aliases'])
        self.assertEqual(self.bundle['resumo']['total_janelas_conectadas'], 64)


if __name__ == '__main__':
    unittest.main()
