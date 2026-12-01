import userService from "../services/userService.js";
import { getCartItemMap } from "../utils/helper.js";
import HTTP_STATUS from "../Constants/httpStatus.js";
import MESSAGES from "../Constants/messages.js";

class UserController {
async getHome(req, res, next) {
  try {
    const user = req.session.user || null;
    const [cartItemMap, data] = await Promise.all([
      getCartItemMap(user ? user._id : null),
      userService.getHomeData()
    ]);

    res.render("user/home", {
      user,
      cartItemMap,
      ...data
    });
  } catch (error) {
    next(error);
  }
}

async getShopPage(req, res, next) {
  try {
    const user = req.session.user || null;
    const cartItemMap = await getCartItemMap(user ? user._id : null);
    const { search, sort, category, page = 1, limit = 8 } = req.query;

    const data = await userService.getShopData({ 
      search, 
      sort, 
      category, 
      page: parseInt(page),
      limit: parseInt(limit)
    });
    
    if (req.query.ajax) {
      res.set('X-Has-More', data.hasMore.toString());
      if (req.query.append) {
        return res.render("partials/User/productGridAppend", {
          ...data,
          user,
          cartItemMap
        });
      }
      return res.render("partials/User/productGrid", {
        ...data,
        search,
        sort,
        category,
        user,
        cartItemMap,
        currentPage: parseInt(page),
        limit: parseInt(limit)
      });
    }

    res.render("user/shop", {
      ...data,
      search,
      sort,
      category,
      user,
      cartItemMap,
      currentPage: parseInt(page),
      limit: parseInt(limit)
    });
  } catch (error) {
    next(error);
  }
}

async getSingleProduct(req, res, next) {
  const { id } = req.params;
  try {
    const user = req.session.user || null;
    const cartItemMap = await getCartItemMap(user ? user._id : null);
    
    const data = await userService.getProductDetails(id);
    if (!data) {
      return next({ statusCode: HTTP_STATUS.NOT_FOUND, message: MESSAGES.USER.PRODUCT_NOT_FOUND });
    }

    const { product } = data;
    const categoryName = product.category ? product.category.name : MESSAGES.USER.UNCATEGORIZED;
    const discountedPrice = data.bestOffer ? data.bestOffer.discountedPrice : product.price;

    res.render("user/single-product", {
      user,
      cartItemMap,
      ...data,
      categoryName,
      discountedPrice,
      currentPage: 1
    });
  } catch (error) {
    next(error);
  }
}

async loadMoreRelatedProducts(req, res, next) {
  try {
    const user = req.session.user || null;
    const cartItemMap = await getCartItemMap(user ? user._id : null);
    const { productId, categoryId, page = 2 } = req.query;

    const data = await userService.getMoreRelatedProducts(productId, categoryId, parseInt(page));

    // Render with the shared product card so appended cards match the page
    res.render("partials/User/productGridAppend", {
      productsWithOffers: data.products,
      cartItemMap
    }, (error, html) => {
      if (error) return next(error);
      res.status(HTTP_STATUS.OK).json({ ...data, cartItemMap, html });
    });
  } catch (error) {
    next(error);
  }
}

async loadMoreProducts(req, res, next) {
  try {
    const user = req.session.user || null;
    const cartItemMap = await getCartItemMap(user ? user._id : null);
    const { search, sort, category, page = 2 } = req.query;

    const data = await userService.getShopData({ search, sort, category, page: parseInt(page) });

    res.status(HTTP_STATUS.OK).json({ products: data.productsWithOffers, cartItemMap, hasMore: data.hasMore });
  } catch (error) {
    next(error);
  }
}

async getSectionReplacement(req, res, next) {
  try {
    const user = req.session.user || null;
    const cartItemMap = await getCartItemMap(user ? user._id : null);
    const { section, productId, categoryId, exclude = "" } = req.query;
    const excludeProductIds = exclude
      .split(",")
      .map((id) => id.trim())
      .filter(Boolean);

    const data = await userService.getSectionReplacement({
      section,
      productId,
      categoryId,
      excludeProductIds
    });

    if (!data.products.length) {
      return res.status(HTTP_STATUS.OK).json({ success: true, html: "", hasMore: false });
    }

    const replacement = data.products[0];
    return res.render("partials/User/productCard", {
      product: replacement.product,
      bestOffer: replacement.bestOffer,
      averageRating: replacement.averageRating,
      cartItemMap
    }, (error, html) => {
      if (error) return next(error);
      res.status(HTTP_STATUS.OK).json({ success: true, html, hasMore: data.hasMore });
    });
  } catch (error) {
    next(error);
  }
}

async getProductAvailability(req, res, next) {
  try {
    const data = await userService.getProductAvailability(req.params.id);
    res.status(HTTP_STATUS.OK).json(data);
  } catch (error) {
    next(error);
  }
}
}

const userController = new UserController();

const getHome = userController.getHome.bind(userController);
const getSingleProduct = userController.getSingleProduct.bind(userController);
const loadMoreRelatedProducts = userController.loadMoreRelatedProducts.bind(userController);
const getShopPage = userController.getShopPage.bind(userController);
const loadMoreProducts = userController.loadMoreProducts.bind(userController);
const getSectionReplacement = userController.getSectionReplacement.bind(userController);
const getProductAvailability = userController.getProductAvailability.bind(userController);

export {
  getHome,
  getSingleProduct,
  loadMoreRelatedProducts,
  getShopPage,
  loadMoreProducts,
  getSectionReplacement,
  getProductAvailability
};
