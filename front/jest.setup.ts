import "@testing-library/jest-dom/jest-globals";

// jsdom n'implémente pas scrollIntoView (utilisé pour l'auto-scroll du chat).
Element.prototype.scrollIntoView = jest.fn();
