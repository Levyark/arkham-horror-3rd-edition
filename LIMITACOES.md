# Limites conhecidos da mesa experimental

- **Artes não inclusas no GitHub:** o repositório contém apenas o código. É necessário carregar suas próprias imagens pela tela **Gerenciar Artes** (ou usar o fallback 3D procedural simples). Veja [GUIA_ARTES_E_MULTIPLAYER.md](GUIA_ARTES_E_MULTIPLAYER.md).
- **Túnel público rápido (`trycloudflare.com`):** túneis rápidos da Cloudflare não têm garantia de uptime permanente e mudam de subdomínio a cada reinício. Quando o link mudar, use **Jogar com Amigos → Reconectar Amigos** para gerar links de uso único (`#rejoin=...`) em 1 clique. O acesso externo só permanece aberto enquanto o computador anfitrião e o servidor estiverem ligados.
- **Rede Local / Firewall:** no modo LAN/VPN, o Firewall do Windows pode pedir permissão na primeira ativação (marque apenas *Redes Privadas*).
- **Cobertura de regras:** os 13 cenários estão integrados com grande cobertura de automação e fluxos assistidos, mas combinações raras de efeitos simultâneos, cartas de expansão e exceções específicas de monstros ainda podem exigir ajuste manual (sempre disponível na barra de ferramentas da mesa).
- **Decisões pendentes e desfazer:** escolhas individuais de alocação, cura ou destino aguardam o jogador responsável (se desconectar, a partida espera até ele voltar). O desfazer cobre até 12 comandos, mas não apaga informações já reveladas aos jogadores nem retrocede chat ou cronômetro.
- **Persistência:** as salas ficam em `private/rooms.sqlite`. Pare o servidor antes de copiar o arquivo para backup manual.
- **Navegadores e dispositivos:** validação automatizada executada principalmente em Chrome/Chromium (desktop e mobile emulado). Testes prolongados em Safari/iOS físico, Firefox e seis dispositivos físicos simultâneos ainda estão pendentes.
- **Sem autenticação de conta:** o controle administrativo depende do acesso local (`localhost`). Não exponha a porta diretamente na Internet sem proxy reverso/TLS adequado.
