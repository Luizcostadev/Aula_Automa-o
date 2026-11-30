/// <reference types="cypress"/>

// ==========================================================
// Automation Exercise - https://automationexercise.com/
// 6 cenários: busca + carrinho, busca sem resultado, detalhes
// do produto, filtro por categoria, remoção do carrinho e
// login inválido.
// ==========================================================

const URL = 'https://automationexercise.com/';

// O site carrega muitos anúncios do Google que geram erros de JS
// e pop-ups (#google_vignette). Bloqueamos para o teste não quebrar.
function bloquearAnuncios() {
    const dominios = [
        '**/pagead2.googlesyndication.com/**',
        '**/googleads.g.doubleclick.net/**',
        '**/*.doubleclick.net/**',
        '**/fundingchoicesmessages.google.com/**',
        '**/adservice.google.com/**',
    ];
    dominios.forEach((url) => cy.intercept(url, { statusCode: 204, body: '' }));
}

describe('Automation Exercise', { defaultCommandTimeout: 10000 }, () => {
    beforeEach(() => {
        // Erros de JS de scripts de terceiros do site não devem derrubar o teste
        cy.on('uncaught:exception', () => false);
        bloquearAnuncios();
        cy.visit(URL);
        cy.get('.logo img').should('be.visible');
    });

    it('Deve buscar um produto, adicionar ao carrinho e validar no resumo', () => {
        // 1. Acessar a aba de produtos
        cy.contains('a', 'Products').click();
        cy.url().should('include', '/products');

        // 2. Pesquisar um item específico
        cy.get('#search_product').type('Blue Top');
        cy.get('#submit_search').click();
        cy.contains('Searched Products').should('be.visible');

        // 3. Adicionar o primeiro resultado ao carrinho
        cy.get('.productinfo a.add-to-cart').first().click();

        // 4. Clicar em "View Cart" dentro do modal de confirmação
        cy.get('#cartModal').should('be.visible');
        cy.contains('u', 'View Cart').click();

        // 5. Validar produto e quantidade na tabela do carrinho
        cy.get('#cart_info_table').should('contain.text', 'Blue Top');
        cy.get('.cart_quantity button').should('have.text', '1');
    });

    it('Não deve retornar produtos ao buscar um item inexistente', () => {
        cy.contains('a', 'Products').click();
        cy.get('#search_product').type('produtoInexistente123');
        cy.get('#submit_search').click();

        cy.contains('Searched Products').should('be.visible');
        cy.get('.features_items .product-image-wrapper').should('not.exist');
    });

    it('Deve exibir os detalhes completos do produto', () => {
        cy.contains('a', 'Products').click();
        cy.get('.choose a[href="/product_details/1"]').click();

        cy.url().should('include', '/product_details/1');
        cy.get('.product-information h2').should('have.text', 'Blue Top');
        cy.get('.product-information').within(() => {
            cy.contains('Category:').should('be.visible');
            cy.contains('Rs.').should('be.visible');
            cy.contains('Availability:').should('be.visible');
            cy.contains('Condition:').should('be.visible');
            cy.contains('Brand:').should('be.visible');
        });
    });

    it('Deve filtrar produtos pela categoria Women > Dress', () => {
        cy.get('a[href="#Women"]').click();
        cy.get('#Women').should('be.visible').contains('a', 'Dress').click();

        cy.url().should('include', '/category_products/1');
        cy.get('.features_items .title').should('contain.text', 'Women - Dress Products');
        cy.get('.features_items .product-image-wrapper').should('have.length.at.least', 1);
    });

    it('Deve remover o produto do carrinho e exibir carrinho vazio', () => {
        // O mesmo produto aparece em "Features Items" e "Recommended", por isso o .first()
        cy.get('.features_items .productinfo a.add-to-cart[data-product-id="1"]').first().click();
        cy.get('#cartModal').should('be.visible');
        cy.contains('u', 'View Cart').click();
        cy.get('#cart_info_table tbody tr').should('have.length', 1);

        cy.get('.cart_quantity_delete').click();

        cy.get('#empty_cart').should('be.visible').and('contain.text', 'Cart is empty!');
    });

    it('Não deve logar com e-mail e senha incorretos', () => {
        cy.contains('a', 'Signup / Login').click();
        cy.contains('h2', 'Login to your account').should('be.visible');

        cy.get('[data-qa="login-email"]').type('naoexiste_qa_teste@exemplo.com');
        cy.get('[data-qa="login-password"]').type('senhaErrada123', { log: false });
        cy.get('[data-qa="login-button"]').click();

        cy.contains('p', 'Your email or password is incorrect!').should('be.visible');
    });
});
