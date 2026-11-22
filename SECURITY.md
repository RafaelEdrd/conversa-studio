# Segurança e responsabilidade operacional

Esta aplicação é um **laboratório local**, não uma implantação comercial pronta. Utilize somente dados sintéticos.

- Nunca publique `var/`, bancos SQLite, `.env`, logs, senhas ou tokens em repositórios públicos.
- Não hospede os endpoints de backend do laboratório diretamente na Internet.
- A pasta `showcase/` é pública e seus arquivos JavaScript são visíveis para qualquer visitante; nunca incorpore segredos neles.
- O pacote público de demonstrações é fisicamente separado do código de servidor e das páginas privadas.
- Integrações com provedores ou aplicações reais exigem autorização, isolamento por cliente, controles de acesso, rate limits, backup, logs, política de retenção e avaliação de segurança.
- Qualquer confirmação de mensagens, agenda, pagamentos ou operações reais deve depender da confirmação do provedor. As simulações não fazem essas operações.

A aplicação é fornecida como código de demonstração e exige análise técnica específica antes de operar com dados pessoais ou financeiros.
