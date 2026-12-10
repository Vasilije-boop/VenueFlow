import { Test, TestingModule } from '@nestjs/testing';
import { SmenaController } from './smena.controller.js';

describe('SmenaController', () => {
  let controller: SmenaController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SmenaController],
    }).compile();

    controller = module.get<SmenaController>(SmenaController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
