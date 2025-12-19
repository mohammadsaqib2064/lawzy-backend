/**
 * Middleware to validate request body using Zod schema
 * @param {z.ZodSchema} schema - Zod validation schema
 */
export const validate = (schema) => {
  return (req, res, next) => {
    try {
      // Validate request body
      const validated = schema.parse(req.body);
      // Replace req.body with validated data
      req.body = validated;
      next();
    } catch (error) {
      if (error.name === 'ZodError') {
        const errors = error.errors.map((err) => ({
          field: err.path.join('.'),
          message: err.message,
        }));

        return res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Invalid request data',
          errors,
        });
      }

      return res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: error.message || 'Invalid request data',
      });
    }
  };
};

/**
 * Middleware to validate request params
 * @param {z.ZodSchema} schema - Zod validation schema
 */
export const validateParams = (schema) => {
  return (req, res, next) => {
    try {
      const validated = schema.parse(req.params);
      req.params = validated;
      next();
    } catch (error) {
      if (error.name === 'ZodError') {
        const errors = error.errors.map((err) => ({
          field: err.path.join('.'),
          message: err.message,
        }));

        return res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Invalid URL parameters',
          errors,
        });
      }

      return res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: error.message || 'Invalid URL parameters',
      });
    }
  };
};

/**
 * Middleware to validate query parameters
 * @param {z.ZodSchema} schema - Zod validation schema
 */
export const validateQuery = (schema) => {
  return (req, res, next) => {
    try {
      const validated = schema.parse(req.query);
      req.query = validated;
      next();
    } catch (error) {
      if (error.name === 'ZodError') {
        const errors = error.errors.map((err) => ({
          field: err.path.join('.'),
          message: err.message,
        }));

        return res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Invalid query parameters',
          errors,
        });
      }

      return res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: error.message || 'Invalid query parameters',
      });
    }
  };
};

