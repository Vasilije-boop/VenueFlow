import { Test, TestingModule } from '@nestjs/testing';
import { ProizvodController } from './proizvod.controller.js';
import { ProizvodService } from './proizvod.service.js';

describe('ProizvodController', () => {
  let controller: ProizvodController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProizvodController],
      providers: [ProizvodService],
    }).compile();

    controller = module.get<ProizvodController>(ProizvodController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
