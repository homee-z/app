import { describe, it, expect } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import { Avatar } from "./Avatar";

describe("Avatar", () => {
  it("shows the initial when there is no photo", () => {
    render(<Avatar firstName="alice" isMe />);
    expect(screen.getByLabelText("alice (moi)").textContent).toBe("A");
  });

  it("shows the photo when there is one", () => {
    render(<Avatar firstName="alice" isMe src="http://localhost:3001/avatars/a.jpg" />);
    const img = screen.getByRole("img", { name: "alice (moi)" });
    expect(img.getAttribute("src")).toBe("http://localhost:3001/avatars/a.jpg");
  });
});
