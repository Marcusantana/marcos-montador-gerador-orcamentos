const form = document.getElementById('budget-form');
const moveisList = document.getElementById('moveis-list');
const btnAddMovel = document.getElementById('btn-add-movel');
const inputCliente = document.getElementById('input-cliente');
const inputCep = document.getElementById('input-cep');
const inputLogradouro = document.getElementById('input-logradouro');
const inputBairro = document.getElementById('input-bairro');
const inputNumero = document.getElementById('input-numero');
const inputComplemento = document.getElementById('input-complemento');

const OPCOES_SERVICO = [
  { value: 'montagem', label: 'Montagem' },
  { value: 'montagem + instalação', label: 'Montagem + Instalação' },
  { value: 'desmontagem', label: 'Desmontagem' },
  { value: 'desmontagem + montagem', label: 'Desmontagem + Montagem' },
  { value: 'instalação', label: 'Instalação' },
  { value: 'instalação de cortinas', label: 'Instalação de cortinas' },
  { value: 'instalação + suporte TV', label: 'Instalação + Suporte TV' },
  { value: 'ajuste/reparo', label: 'Ajuste/Reparo' }
];

let ultimoCepConsultado = '';

function escapeHTML(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function buscarViaCep(cepDigits) {
  if (cepDigits.length !== 8 || cepDigits === ultimoCepConsultado) {
    return;
  }
  ultimoCepConsultado = cepDigits;
  try {
    const response = await fetch(`https://viacep.com.br/ws/${cepDigits}/json/`);
    if (!response.ok) {
      throw new Error('Falha na resposta do ViaCEP');
    }
    const data = await response.json();
    if (data.erro) {
      alert('CEP não encontrado. Você pode preencher o endereço manualmente.');
      return;
    }
    if (data.logradouro && inputLogradouro) {
      inputLogradouro.value = data.logradouro;
    }
    if (data.bairro && inputBairro) {
      inputBairro.value = data.bairro;
    }
    if (data.complemento && inputComplemento && !inputComplemento.value.trim()) {
      inputComplemento.value = data.complemento;
    }
    if (inputNumero && !inputNumero.value.trim()) {
      inputNumero.focus();
    }
  } catch (error) {
    console.error('Erro ao consultar o ViaCEP:', error);
  }
}

inputCep.addEventListener('input', (e) => {
  let digits = e.target.value.replace(/\D/g, '').slice(0, 8);
  if (digits.length > 5) {
    digits = `${digits.slice(0, 5)}-${digits.slice(5)}`;
  }
  e.target.value = digits;
  const cepLimpo = digits.replace(/\D/g, '');
  if (cepLimpo.length === 8) {
    buscarViaCep(cepLimpo);
  } else {
    ultimoCepConsultado = '';
  }
});

inputCep.addEventListener('blur', () => {
  const cepLimpo = inputCep.value.replace(/\D/g, '');
  if (cepLimpo.length === 8) {
    buscarViaCep(cepLimpo);
  }
});

function aplicarMascaraMoeda(input) {
  input.addEventListener('input', (e) => {
    const digits = e.target.value.replace(/\D/g, '');
    if (!digits) {
      e.target.value = '';
      return;
    }
    e.target.value = (Number(digits) / 100).toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  });
}
document.querySelectorAll('.input-movel-preco').forEach(aplicarMascaraMoeda);

function montarOptionsServico() {
  return OPCOES_SERVICO
    .map((item) => `<option value="${item.value}">${item.label}</option>`)
    .join('');
}

btnAddMovel.addEventListener('click', () => {
  const item = document.createElement('div');
  item.className = 'movel-item';
  item.innerHTML = `
    <button type="button" class="btn-remove-movel" title="Remover móvel">✖</button>
    <div class="field">
      <label>Móvel / Descrição</label>
      <input type="text" class="input-movel-nome" placeholder="Ex: Painel de TV" required>
    </div>
    <div class="field">
      <label>Tipo de serviço</label>
      <select class="input-movel-servico" required>
        <option value="" disabled selected>Selecione o serviço</option>
        ${montarOptionsServico()}
      </select>
    </div>
    <div class="row-item-values">
      <div class="field">
        <label>Quantidade</label>
        <input type="number" class="input-movel-qtd" value="1" min="1" required>
      </div>
      <div class="field">
        <label>Valor Unit. (R$)</label>
        <input type="text" class="input-movel-preco" placeholder="0,00" required>
      </div>
    </div>
    <div class="field field-movel-obs">
      <label>Observações deste móvel</label>
      <textarea class="input-movel-obs" rows="3" placeholder="Ex: Parede de drywall, necessita bucha específica..."></textarea>
    </div>
  `;

  const priceInput = item.querySelector('.input-movel-preco');
  aplicarMascaraMoeda(priceInput);
  item.querySelector('.btn-remove-movel').addEventListener('click', () => {
    item.remove();
  });
  moveisList.appendChild(item);
  item.querySelector('.input-movel-nome').focus();
});

function formatCurrencyBR(value) {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });
}

function formatDateBR(date) {
  return date.toLocaleDateString('pt-BR');
}

function preencherDocumento() {
  const hoje = new Date();
  const validade = new Date(hoje);
  validade.setDate(validade.getDate() + 15);

  document.getElementById('pdf-emissao').textContent = formatDateBR(hoje);
  document.getElementById('pdf-validade').textContent = formatDateBR(validade);

  const cliente = inputCliente ? inputCliente.value.trim() : '';
  const logradouro = inputLogradouro.value.trim();
  const numero = inputNumero.value.trim();
  const complemento = inputComplemento.value.trim();
  const bairro = inputBairro.value.trim();
  const cep = inputCep.value.trim();

  document.getElementById('pdf-cliente').textContent = cliente || '-';
  const sigCliente = document.getElementById('sig-cliente');
  if (sigCliente) {
    sigCliente.textContent = cliente || 'De acordo (Cliente)';
  }

  document.getElementById('pdf-logradouro').textContent = logradouro;
  document.getElementById('pdf-numero').textContent = numero;
  document.getElementById('pdf-complemento').textContent = complemento || '-';
  document.getElementById('pdf-bairro').textContent = bairro;
  document.getElementById('pdf-cep').textContent = cep;

  const tbody = document.getElementById('pdf-items-body');
  tbody.innerHTML = '';

  const itens = document.querySelectorAll('.movel-item');
  let totalGeral = 0;

  itens.forEach((item, index) => {
    const nome = item.querySelector('.input-movel-nome').value.trim();
    const servicoEl = item.querySelector('.input-movel-servico');
    const servicoLabel = servicoEl && servicoEl.selectedIndex >= 0
      ? servicoEl.options[servicoEl.selectedIndex].text
      : '-';
    const obsEl = item.querySelector('.input-movel-obs');
    const observacao = obsEl ? obsEl.value.trim() : '';
    const qtd = Number(item.querySelector('.input-movel-qtd').value) || 1;
    const precoDigits = item.querySelector('.input-movel-preco').value.replace(/\D/g, '');
    const valorUnit = Number(precoDigits) / 100;
    const subtotal = valorUnit * qtd;
    totalGeral += subtotal;

    const obsHtml = observacao
      ? `<span class="item-obs-pdf"><strong>Obs.:</strong> ${escapeHTML(observacao)}</span>`
      : '';

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="cell-center">${String(index + 1).padStart(3, '0')}</td>
      <td><strong>${escapeHTML(nome)}</strong>${obsHtml}</td>
      <td class="cell-center">${escapeHTML(servicoLabel)}</td>
      <td class="cell-center">${qtd}</td>
      <td class="cell-right">${formatCurrencyBR(valorUnit)}</td>
      <td class="cell-right">${formatCurrencyBR(subtotal)}</td>
    `;
    tbody.appendChild(tr);
  });

  document.getElementById('pdf-geral').innerHTML = `<strong>${formatCurrencyBR(totalGeral)}</strong>`;

  return cliente || logradouro || 'Cliente';
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const nomeRef = preencherDocumento();
  const tituloAnterior = document.title;
  document.title = `Orcamento - ${nomeRef}`;
  window.print();
  document.title = tituloAnterior;
});

const btnSharePdf = document.getElementById('btn-share-pdf');

function aguardarImagens(container) {
  const imgs = Array.from(container.querySelectorAll('img'));
  return Promise.all(
    imgs.map((img) => {
      if (img.complete) return Promise.resolve();
      return new Promise((resolve) => {
        img.addEventListener('load', resolve, { once: true });
        img.addEventListener('error', resolve, { once: true });
      });
    })
  );
}

if (btnSharePdf) {
  btnSharePdf.addEventListener('click', async () => {
    if (!form.reportValidity()) {
      return;
    }

    const nomeRef = preencherDocumento();
    const nomeArquivo = `Orcamento - ${nomeRef}.pdf`.replace(/[\\/:*?"<>|]/g, '');
    const docSheet = document.getElementById('doc-sheet');
    const labelEl = btnSharePdf.querySelector('.btn-share-label');
    const textoOriginal = labelEl ? labelEl.textContent : 'Enviar Orçamento';

    btnSharePdf.disabled = true;
    if (labelEl) {
      labelEl.textContent = 'Gerando PDF...';
    }

    const scrollYAtual = window.scrollY;
    window.scrollTo(0, 0);
    docSheet.classList.add('rendering-pdf');

    await aguardarImagens(docSheet);
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 150)))
    );

    const alturaCaptura = Math.max(docSheet.scrollHeight, 1122);

    try {
      const worker = html2pdf()
        .set({
          margin: [6, 6, 6, 6],
          filename: nomeArquivo,
          image: { type: 'jpeg', quality: 0.95 },
          html2canvas: {
            scale: 2,
            useCORS: true,
            allowTaint: true,
            logging: false,
            backgroundColor: '#ffffff',
            scrollX: 0,
            scrollY: 0,
            x: 0,
            y: 0,
            width: 794,
            height: alturaCaptura,
            windowWidth: 794
          },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        })
        .from(docSheet);

      const pdfBlob = await worker.outputPdf('blob');
      const arquivoPdf = new File([pdfBlob], nomeArquivo, { type: 'application/pdf' });

      if (navigator.canShare && navigator.canShare({ files: [arquivoPdf] })) {
        await navigator.share({
          title: nomeArquivo.replace('.pdf', ''),
          text: `Segue o orçamento de montagem de móveis - ${nomeRef}`,
          files: [arquivoPdf]
        });
      } else {
        const urlBlob = URL.createObjectURL(pdfBlob);
        const link = document.createElement('a');
        link.href = urlBlob;
        link.download = nomeArquivo;
        link.click();
        URL.revokeObjectURL(urlBlob);
      }
    } catch (error) {
      if (error.name !== 'AbortError') {
        console.error('Erro ao compartilhar orçamento:', error);
        alert('Não foi possível gerar/compartilhar o PDF. Use o botão Gerar PDF.');
      }
    } finally {
      docSheet.classList.remove('rendering-pdf');
      window.scrollTo(0, scrollYAtual);
      btnSharePdf.disabled = false;
      if (labelEl) {
        labelEl.textContent = textoOriginal;
      }
    }
  });
}
