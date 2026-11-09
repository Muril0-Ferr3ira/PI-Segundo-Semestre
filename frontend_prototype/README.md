# Pontoazul - Protótipo Visual Mobile (iPhone 17 Pro)
### Projeto Integrador (PI) — Telas para Captura e Apresentação

Este protótipo reproduz com fidelidade de 100% as telas desenhadas no Figma com proporção do **iPhone 17 Pro** (iOS 18+).

---

## 📱 Telas Contempladas

1. **Login - Funcionário**: Login padrão com credencial corporativa (`marina@acme.com.br`).
2. **Login - Gestor / RH**: Aba ativa para equipe de RH / liderança (`rh@acme.com.br`).
3. **Início - Dentro do Raio (15:10)**: Estado normal com localização validada (ACME Matriz - 120m), botão central ciano com biometria facial, stepper de jornada em andamento e botão de simulação.
4. **Início - Fora do Raio (16:44)**: Estado bloqueado fora do perímetro (1,8 km da Matriz), botão de alerta vermelho, aviso de restrição e botão *"Justificar ponto fora da localização"*.
5. **Reconhecimento Facial (Validação)**: Enquadramento biométrico oval, silhueta com cantoneiras de mira, linha laser verde animada e status *"Rosto detectado"*.
6. **Ponto Concluído (15:11)**: Confirmação de registro com sucesso dentro do raio, horário registrado, local verificado e botão *"Voltar ao início"*.
7. **Início - Jornada Concluída (15:12)**: Dashboard atualizado pós-batida, com status *"Completo"*, 4 etapas confirmadas na linha do tempo e total de 08h 03min calculadas.
8. **Justificar Localização (Formulário)**: Tela com campos de motivo (Visita externa), justificativa detalhada com contador de caracteres, comprovante anexado e botão de validação com Face ID.
9. **Justificativa Enviada (17:10)**: Tela de sucesso para batida externa encaminhada para aprovação do gestor.

---

## 🚀 Como Abrir e Tirar os Prints

- **Opção 1**: Dê dois cliques no arquivo `abrir_visual_pontoazul.bat` na pasta `frontend`.
- **Opção 2**: Abra diretamente o arquivo `index.html` em qualquer navegador (Google Chrome, Microsoft Edge, etc.).

### ⌨️ Atalhos de Teclado Rápidos para Prints:
Pressione as teclas numéricas de **`1` a `9`** no teclado para alternar instantaneamente entre cada uma das 9 telas!

### ⚙️ Recursos de Captura:
- **Botão "Sem Moldura (Clean) / Com Moldura"**: Remove a carcaça de titânio do iPhone caso você queira tirar um print plano direto do layout.
- **Botão "Imprimir / PDF"**: Abre a caixa de diálogo com layout já otimizado via CSS `@media print` para exportar direto para o documento do PI.
- **Fluxo Interativo Completo**: Você também pode navegar clicando normalmente nos botões do app (clicar em *Entrar*, tocar no *botão biométrico*, clicar em *Confirmar identidade*, etc.).
