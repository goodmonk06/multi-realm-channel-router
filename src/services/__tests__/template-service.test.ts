import { describe, it, expect, beforeEach } from 'vitest';
import { TemplateService } from '../template-service';

describe('TemplateService', () => {
  let service: TemplateService;

  beforeEach(() => {
    service = new TemplateService();
  });

  describe('variable extraction', () => {
    it('should extract variables from template content', () => {
      const content = 'Hello {{ name }}, welcome to {{ community }}!';
      const variables = (service as any).extractVariablesFromContent(content);

      expect(variables).toContain('name');
      expect(variables).toContain('community');
      expect(variables).toHaveLength(2);
    });

    it('should handle templates with no variables', () => {
      const content = 'Hello, welcome!';
      const variables = (service as any).extractVariablesFromContent(content);

      expect(variables).toHaveLength(0);
    });

    it('should handle duplicate variables', () => {
      const content = 'Hello {{ name }}, nice to see you {{ name }}!';
      const variables = (service as any).extractVariablesFromContent(content);

      expect(variables).toContain('name');
      expect(variables).toHaveLength(1);
    });

    it('should handle variables with whitespace', () => {
      const content = 'Hello {{  name  }}!';
      const variables = (service as any).extractVariablesFromContent(content);

      expect(variables).toContain('name');
    });
  });

  describe('variable validation', () => {
    it('should validate that all variables in content are declared', () => {
      const declared = ['name', 'age'];
      const content = 'Hello {{ name }}, you are {{ age }} years old';

      const contentVars = (service as any).extractVariablesFromContent(content);
      const undeclared = contentVars.filter((v: string) => !declared.includes(v));

      expect(undeclared).toHaveLength(0);
    });

    it('should detect undeclared variables', () => {
      const declared = ['name'];
      const content = 'Hello {{ name }}, you are {{ age }} years old';

      const contentVars = (service as any).extractVariablesFromContent(content);
      const undeclared = contentVars.filter((v: string) => !declared.includes(v));

      expect(undeclared).toContain('age');
    });
  });
});
