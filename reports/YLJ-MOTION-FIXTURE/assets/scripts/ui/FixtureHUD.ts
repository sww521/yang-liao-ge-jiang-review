// Fixture HUD: observation only, never participates in judgement.
import { Node, Label, Canvas } from 'cc';
export class FixtureHUD {
  private label: Label;
  constructor(parent: Node) {
    const canvas = new Node('Canvas'); parent.addChild(canvas);
    canvas.addComponent(Canvas);
    const n = new Node('FixtureHUD'); canvas.addChild(n);
    n.setPosition(-520, 330, 0);
    this.label = n.addComponent(Label);
    this.label.fontSize = 20;
    this.label.string = 'YLJ-MOTION-FIXTURE';
  }
  show(text: string): void { this.label.string = text; }
}
