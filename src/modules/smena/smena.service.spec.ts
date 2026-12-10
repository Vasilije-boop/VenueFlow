import { Test, TestingModule } from '@nestjs/testing';
import { SmenaService } from './smena.service.js';

describe('SmenaService', () => {
  let service: SmenaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [SmenaService],
    }).compile();

    service = module.get<SmenaService>(SmenaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
