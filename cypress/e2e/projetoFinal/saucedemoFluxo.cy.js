/// <reference types="cypress"/>

// ==========================================================
// Sauce Demo - https://www.saucedemo.com/
// 6 cenários: login válido, senha incorreta, usuário bloqueado,
// compra completa, carrinho (adicionar/remover) e ordenação.
// ==========================================================

const URL = 'https://www.saucedemo.com/';

const usuarios = {
    padrao: 'standard_user',
    bloqueado: 'locked_out_user',
    senha: 'secret_sauce',
};

function login(usuario, senha) {
    cy.visit(URL);
    cy.get('[data-test="username"]').type(usuario);
    cy.get('[data-test="password"]').type(senha, { log: false });
    cy.get('[data-test="login-button"]').click();
}

describe('Sauce Demo - Login', { defaultCommandTimeout: 10000 }, () => {
    it('Deve logar com usuário válido e exibir a lista de produtos', () => {
        login(usuarios.padrao, usuarios.senha);

        cy.url().should('include', '/inventory.html');
        cy.get('[data-test="title"]').should('have.text', 'Products');
        cy.get('[data-test="inventory-item"]').should('have.length', 6);
    });

    it('Não deve logar com senha incorreta', () => {
        login(usuarios.padrao, 'senha_errada');

        cy.get('[data-test="error"]')
            .should('be.visible')
            .and('contain.text', 'Username and password do not match any user in this service');
        cy.url().should('not.include', '/inventory.html');
    });

    it('Não deve logar com usuário bloqueado', () => {
        login(usuarios.bloqueado, usuarios.senha);

        cy.get('[data-test="error"]')
            .should('be.visible')
            .and('contain.text', 'Sorry, this user has been locked out.');
    });
});

describe('Sauce Demo - Usuário logado', { defaultCommandTimeout: 10000 }, () => {
    beforeEach(() => {
        login(usuarios.padrao, usuarios.senha);
        cy.url().should('include', '/inventory.html');
    });

    it('Deve selecionar um produto e finalizar a compra com sucesso', () => {
        // 1. Adicionar produto ao carrinho
        cy.get('[data-test="add-to-cart-sauce-labs-backpack"]').click();
        cy.get('.shopping_cart_badge').should('have.text', '1');

        // 2. Carrinho e iniciar checkout
        cy.get('.shopping_cart_link').click();
        cy.get('.inventory_item_name').should('have.text', 'Sauce Labs Backpack');
        cy.get('[data-test="checkout"]').click();

        // 3. Preencher dados
        cy.get('[data-test="firstName"]').type('João');
        cy.get('[data-test="lastName"]').type('Silva');
        cy.get('[data-test="postalCode"]').type('58000000');
        cy.get('[data-test="continue"]').click();

        // 4. Confirmar resumo e finalizar pedido
        cy.get('.summary_total_label').should('be.visible');
        cy.get('[data-test="finish"]').click();

        // 5. Validar mensagem final e carrinho vazio
        cy.get('.complete-header').should('have.text', 'Thank you for your order!');
        cy.get('.shopping_cart_badge').should('not.exist');
    });

    it('Deve adicionar e remover produtos do carrinho atualizando o contador', () => {
        cy.get('[data-test="add-to-cart-sauce-labs-backpack"]').click();
        cy.get('[data-test="add-to-cart-sauce-labs-bike-light"]').click();
        cy.get('.shopping_cart_badge').should('have.text', '2');

        // O botão troca para "Remove" depois de adicionar
        cy.get('[data-test="remove-sauce-labs-backpack"]').click();
        cy.get('.shopping_cart_badge').should('have.text', '1');

        // Remove o último item direto pelo carrinho
        cy.get('.shopping_cart_link').click();
        cy.get('.cart_item').should('have.length', 1);
        cy.get('[data-test="remove-sauce-labs-bike-light"]').click();
        cy.get('.cart_item').should('not.exist');
        cy.get('.shopping_cart_badge').should('not.exist');
    });

    it('Deve ordenar os produtos por preço do menor para o maior', () => {
        cy.get('[data-test="product-sort-container"]').select('lohi');

        cy.get('.inventory_item_price').then(($precos) => {
            const valores = [...$precos].map((el) => Number(el.innerText.replace('$', '')));
            const ordenados = [...valores].sort((a, b) => a - b);
            expect(valores).to.deep.equal(ordenados);
        });
    });
});
