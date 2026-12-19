import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";

type Schemas = {
  body?: ZodType;
  query?: ZodType;
  readQuery?: (req: Request) => unknown;
  params?: ZodType;
};

export function validate(schemas: Schemas) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (schemas.body) {
      req.body = schemas.body.parse(req.body);
    }
    if (schemas.query) {
      const query = schemas.readQuery ? schemas.readQuery(req) : req.query;
      res.locals["query"] = schemas.query.parse(query);
    }
    if (schemas.params) {
      res.locals["params"] = schemas.params.parse(req.params);
    }
    next();
  };
}
